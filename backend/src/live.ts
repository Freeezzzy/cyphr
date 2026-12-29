import type { Context } from 'hono'
import type { WSContext, WSEvents } from 'hono/ws'
import { handleClipRemove, handleClipSet } from './live/clips.js'
import { checkMajority, globalSnapshot, handleCancel, handleObject, handlePropose, handleStopGlobal, handleTime } from './live/global.js'
import { handleMessageAdd, handleMessageDelete, handleMessageEdit, handleMessageResolve } from './live/messages.js'
import { handleBpm, handleHover, handleStep } from './live/notes.js'
import { handleClaim, handleRelease, handleResolve, handleSuggest } from './live/ownership.js'
import { handleLock, handlePatternAdd, handlePatternChange, handlePatternDelete, handleSteps, handleView } from './live/patterns.js'
import { broadcast, type Connection, type Hover, type LiveRoom, liveRooms, type PlayMode, toPeer } from './live/state.js'
import { handleAddTrack, handleChangeTrack, handleDeleteTrack, handleMoveTrack, handleSetSound, type NewTrack } from './live/tracks.js'
import type { Env } from './middleware.js'
import { type Clip, listClips } from './storage/clips.js'
import { listMessages, type Target } from './storage/messages.js'
import { DEFAULT_PITCH, DEFAULT_VELOCITY, listNotes, listTracks } from './storage/music.js'
import { listSuggestions } from './storage/ownership.js'
import { listCells, listPatterns } from './storage/patterns.js'
import { getRoom } from './storage/rooms.js'
import { listSounds } from './storage/sounds.js'

// What travels over the WebSocket. Every change is a small command, not the whole room.
// Notes, suggestions, lengths and locks always name the pattern they belong to.
type Command =
  | { type: 'step-set'; patternId: string; trackId: string; start: number; pitch?: number; on: boolean; length?: number; velocity?: number; muted?: boolean }
  | { type: 'bpm'; bpm: number }
  | { type: 'hover'; hover: Hover }
  | { type: 'view'; patternId: string }
  | { type: 'claim' | 'release'; trackId: string }
  | { type: 'lock'; patternId: string; trackId?: string; locked: boolean }
  | { type: 'steps'; patternId: string; trackId: string; steps: number }
  | { type: 'suggest'; patternId: string; trackId: string; start: number; pitch?: number; wanted: boolean | null }
  | { type: 'resolve'; patternId: string; trackId: string; accept: boolean }
  | { type: 'propose-play'; play: PlayMode }
  | { type: 'cancel-proposal' | 'stop-global' }
  | { type: 'object'; proposalId: string }
  | { type: 'time'; sent: number }
  | { type: 'add-track'; patternId: string; track: NewTrack }
  | { type: 'set-sound'; trackId: string; sound: string }
  | { type: 'track-change'; trackId: string; name?: string; volume?: number; pan?: number }
  | { type: 'track-delete'; trackId: string }
  | { type: 'track-move'; trackId: string; by: -1 | 1 }
  | { type: 'pattern-add'; pattern: { id: string; name: string }; copyOf?: string }
  | { type: 'pattern-change'; patternId: string; name?: string; bars?: number | null }
  | { type: 'pattern-delete'; patternId: string }
  | { type: 'clip-set'; clip: Clip }
  | { type: 'clip-remove'; clipId: string }
  | { type: 'message-add'; text: string; target?: Target; parentId?: string }
  | { type: 'message-edit'; messageId: string; text: string }
  | { type: 'message-delete'; messageId: string }
  | { type: 'message-resolve'; messageId: string; resolved: boolean }

function handle(room: LiveRoom, socket: WSContext, connection: Connection, command: Command) {
  if (room.restoring && !/^(time|hover|view|message-)/.test(command.type)) return
  switch (command.type) {
    case 'step-set':
      // Refused (a locked track that is not mine): the sender gets the true state back.
      if (!handleStep(room, socket, connection, command.patternId, command.trackId, command.start, command.pitch ?? DEFAULT_PITCH, command.on, command.length ?? 1, command.velocity ?? DEFAULT_VELOCITY, command.muted === true)) {
        sendSnapshot(room, socket, connection).catch(error => console.error('Snapshot failed:', error))
      }
      break
    case 'bpm': return handleBpm(room, socket, connection, command.bpm)
    case 'hover': return handleHover(room, socket, connection, command.hover)
    case 'view': return handleView(room, socket, connection, command.patternId)
    case 'claim': return handleClaim(room, connection, command.trackId)
    case 'release': return handleRelease(room, connection, command.trackId)
    case 'lock': return handleLock(room, connection, command.patternId, command.trackId, command.locked)
    case 'steps': return handleSteps(room, connection, command.patternId, command.trackId, command.steps)
    case 'suggest': return handleSuggest(room, socket, connection, command.patternId, command.trackId, command.start, command.pitch ?? DEFAULT_PITCH, command.wanted)
    case 'resolve': return handleResolve(room, connection, command.patternId, command.trackId, command.accept)
    case 'propose-play': return handlePropose(room, connection, command.play)
    case 'object': return handleObject(room, connection, command.proposalId)
    case 'cancel-proposal': return handleCancel(room, connection)
    case 'stop-global': return handleStopGlobal(room, connection)
    case 'time': return handleTime(socket, command.sent)
    case 'add-track': return handleAddTrack(room, connection, command.track, command.patternId)
    case 'set-sound': return handleSetSound(room, connection, command.trackId, command.sound)
    case 'track-change': return handleChangeTrack(room, connection, command.trackId, command)
    case 'track-delete': return handleDeleteTrack(room, connection, command.trackId)
    case 'track-move': return handleMoveTrack(room, command.trackId, command.by)
    case 'pattern-add': return handlePatternAdd(room, connection, command.pattern, command.copyOf)
    case 'pattern-change': return handlePatternChange(room, command.patternId, command)
    case 'pattern-delete': return handlePatternDelete(room, command.patternId)
    case 'clip-set': return handleClipSet(room, socket, connection, command.clip)
    case 'clip-remove': return handleClipRemove(room, socket, command.clipId)
    case 'message-add': return handleMessageAdd(room, connection, command)
    case 'message-edit': return handleMessageEdit(room, connection, command.messageId, command.text)
    case 'message-delete': return handleMessageDelete(room, connection, command.messageId)
    case 'message-resolve': return handleMessageResolve(room, connection, command.messageId, command.resolved)
  }
}

// Everything the newcomer needs in one message: the room, its tracks, patterns, notes, suggestions,
// clips, sounds and messages, and who is there. Sent over the live connection itself, so nothing can change
// between loading and connecting, and a reconnect gets the full state again.
export async function sendSnapshot(room: LiveRoom, socket: WSContext, connection: Connection) {
  const [stored, tracks, patterns, clips, sounds, messages] = await Promise.all([getRoom(room.id), listTracks(room.id), listPatterns(room.id), listClips(room.id), listSounds(room.id), listMessages(room.id)])
  const patternIds = patterns.map(pattern => pattern.id)
  const [cells, notes, suggestions] = await Promise.all([listCells(patternIds), listNotes(patternIds), listSuggestions(patternIds)])
  for (const track of tracks) room.tracks.set(track.id, { sound: track.sound, ownerId: track.ownerId })
  for (const id of patternIds) room.patterns.add(id)
  for (const cell of cells) room.cells.set(`${cell.patternId}:${cell.trackId}`, { steps: cell.steps, locked: cell.locked })
  for (const clip of clips) room.clips.set(clip.id, clip)
  connection.colorIndex = stored?.members.find(member => member.id === connection.user.id)?.colorIndex ?? 0
  const peers = [...room.connections.values()].filter(other => other !== connection).map(toPeer)
  const bpm = room.bpm ?? stored?.bpm
  room.bpm ??= stored?.bpm
  socket.send(JSON.stringify({ type: 'snapshot', room: { ...stored, bpm }, tracks, patterns, cells, notes, suggestions, clips, sounds, messages, peers, connectionId: connection.id, ...globalSnapshot(room) }))
}

// Runs once per connection. Login and membership were already checked by the middleware,
// because opening a WebSocket starts as a normal HTTP request (the handshake).
export function liveConnection(c: Context<Env>): WSEvents {
  const roomId = c.req.param('id')!
  const connection: Connection = { id: crypto.randomUUID(), user: c.get('user'), colorIndex: 0, hover: null }
  return {
    onOpen(_event, socket) {
      if (!liveRooms.has(roomId)) liveRooms.set(roomId, { id: roomId, connections: new Map(), tracks: new Map(), patterns: new Set(), cells: new Map(), clips: new Map() })
      const room = liveRooms.get(roomId)!
      room.connections.set(socket, connection)
      sendSnapshot(room, socket, connection)
        .then(() => broadcast(room, socket, { type: 'join', ...toPeer(connection) }))
        .catch((error) => {
          console.error('Snapshot failed:', error)
          socket.close(1011, 'Snapshot failed')
        })
    },
    onMessage(event, socket) {
      const room = liveRooms.get(roomId)
      if (!room) return
      try {
        handle(room, socket, connection, JSON.parse(String(event.data)))
      }
      catch (error) {
        console.error('Invalid message:', error)
      }
    },
    // Whoever leaves takes their place in the list along. The last one out closes the room.
    onClose(_event, socket) {
      const room = liveRooms.get(roomId)
      room?.connections.delete(socket)
      if (room?.connections.size === 0) {
        clearTimeout(room.proposal?.timer)
        liveRooms.delete(roomId)
      }
      else if (room) {
        broadcast(room, socket, { type: 'leave', connectionId: connection.id })
        // Fewer people, fewer objections needed: the proposal may be decided now.
        checkMajority(room)
      }
    },
  }
}
