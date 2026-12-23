import type { Context } from 'hono'
import type { WSContext, WSEvents } from 'hono/ws'
import { checkMajority, globalSnapshot, handleCancel, handleObject, handlePropose, handleStopGlobal, handleTime } from './live/global.js'
import { handleBpm, handleHover, handleStep } from './live/notes.js'
import { handleClaim, handleLock, handleRelease, handleResolve, handleSuggest } from './live/ownership.js'
import { broadcast, type Connection, type Hover, type LiveRoom, liveRooms, toPeer } from './live/state.js'
import { handleAddTrack, handleSetSound, type NewTrack } from './live/tracks.js'
import type { Env } from './middleware.js'
import { DEFAULT_PITCH, listNotes, listTracks } from './storage/music.js'
import { listSuggestions } from './storage/ownership.js'
import { listSounds } from './storage/sounds.js'
import { getRoom } from './storage/rooms.js'

// What travels over the WebSocket. Every change is a small command, not the whole room.
type Command =
  | { type: 'step-set'; trackId: string; start: number; pitch?: number; on: boolean }
  | { type: 'bpm'; bpm: number }
  | { type: 'hover'; hover: Hover }
  | { type: 'claim' | 'release'; trackId: string }
  | { type: 'lock'; trackId: string; locked: boolean }
  | { type: 'suggest'; trackId: string; start: number; pitch?: number; wanted: boolean | null }
  | { type: 'resolve'; trackId: string; accept: boolean }
  | { type: 'propose-play' | 'cancel-proposal' | 'stop-global' }
  | { type: 'object'; proposalId: string }
  | { type: 'time'; sent: number }
  | { type: 'add-track'; track: NewTrack }
  | { type: 'set-sound'; trackId: string; sound: string }

function handle(room: LiveRoom, socket: WSContext, connection: Connection, command: Command) {
  switch (command.type) {
    case 'step-set':
      // Refused (a locked track that is not mine): the sender gets the true state back.
      if (!handleStep(room, socket, connection, command.trackId, command.start, command.pitch ?? DEFAULT_PITCH, command.on)) {
        sendSnapshot(room, socket, connection).catch(error => console.error('Snapshot failed:', error))
      }
      break
    case 'bpm': return handleBpm(room, socket, connection, command.bpm)
    case 'hover': return handleHover(room, socket, connection, command.hover)
    case 'claim': return handleClaim(room, connection, command.trackId)
    case 'release': return handleRelease(room, connection, command.trackId)
    case 'lock': return handleLock(room, connection, command.trackId, command.locked)
    case 'suggest': return handleSuggest(room, socket, connection, command.trackId, command.start, command.pitch ?? DEFAULT_PITCH, command.wanted)
    case 'resolve': return handleResolve(room, connection, command.trackId, command.accept)
    case 'propose-play': return handlePropose(room, connection)
    case 'object': return handleObject(room, connection, command.proposalId)
    case 'cancel-proposal': return handleCancel(room, connection)
    case 'stop-global': return handleStopGlobal(room, connection)
    case 'time': return handleTime(socket, command.sent)
    case 'add-track': return handleAddTrack(room, connection, command.track)
    case 'set-sound': return handleSetSound(room, connection, command.trackId, command.sound)
  }
}

// Everything the newcomer needs in one message: the room, its tracks, notes, suggestions and sounds, and who is there.
// Sent over the live connection itself, so nothing can change between loading and connecting,
// and a reconnect gets the full state again.
async function sendSnapshot(room: LiveRoom, socket: WSContext, connection: Connection) {
  const [stored, tracks, sounds] = await Promise.all([getRoom(room.id), listTracks(room.id), listSounds(room.id)])
  const trackIds = tracks.map(track => track.id)
  const [notes, suggestions] = await Promise.all([listNotes(trackIds), listSuggestions(trackIds)])
  for (const track of tracks) room.tracks.set(track.id, { steps: track.steps, sound: track.sound, ownerId: track.ownerId, locked: track.locked })
  connection.colorIndex = stored?.members.find(member => member.id === connection.user.id)?.colorIndex ?? 0
  const peers = [...room.connections.values()].filter(other => other !== connection).map(toPeer)
  const bpm = room.bpm ?? stored?.bpm
  room.bpm ??= stored?.bpm
  socket.send(JSON.stringify({ type: 'snapshot', room: { ...stored, bpm }, tracks, notes, suggestions, sounds, peers, connectionId: connection.id, ...globalSnapshot(room) }))
}

// Runs once per connection. Login and membership were already checked by the middleware,
// because opening a WebSocket starts as a normal HTTP request (the handshake).
export function liveConnection(c: Context<Env>): WSEvents {
  const roomId = c.req.param('id')!
  const connection: Connection = { id: crypto.randomUUID(), user: c.get('user'), colorIndex: 0, hover: null }
  return {
    onOpen(_event, socket) {
      if (!liveRooms.has(roomId)) liveRooms.set(roomId, { id: roomId, connections: new Map(), tracks: new Map() })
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
