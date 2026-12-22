import type { Context } from 'hono'
import type { WSContext, WSEvents } from 'hono/ws'
import type { Env } from './middleware.js'
import { listNotes, listTracks, setStep } from './storage/music.js'
import { getRoom, type Member, saveBpm } from './storage/rooms.js'

// What travels over the WebSocket. Every change is a small command, not the whole room.
// step-set and bpm are stored; hover only exists while someone is there.
type Hover = { trackId: string; start: number } | null
type Command =
  | { type: 'step-set'; trackId: string; start: number; on: boolean }
  | { type: 'bpm'; bpm: number }
  | { type: 'hover'; hover: Hover }

// Every browser window is its own connection, with its own id.
type Connection = { id: string; user: Member; colorIndex: number; hover: Hover }
// Everyone who has one room open right now, plus what the server has to know to check their commands:
// the length of every track, and the tempo that may not be stored yet.
type LiveRoom = { connections: Map<WSContext, Connection>; steps: Map<string, number>; bpm?: number }
const liveRooms = new Map<string, LiveRoom>()

const MIN_BPM = 40
const MAX_BPM = 240
// The tempo is stored only once nobody changed it for SAVE_DELAY; dragging a slider sends many values.
const SAVE_DELAY = 300
const bpmTimers = new Map<string, ReturnType<typeof setTimeout>>()

// What the others get to know about a connection.
function toPeer({ id, user, colorIndex, hover }: Connection) {
  return { connectionId: id, userId: user.id, name: user.name, avatarUrl: user.avatarUrl, colorIndex, hover }
}

// Who is in a room right now, each person once, even with several windows open. For the overview.
export function liveMembers(roomId: string): Member[] {
  const users = [...(liveRooms.get(roomId)?.connections.values() ?? [])].map(connection => connection.user)
  return [...new Map(users.map(user => [user.id, user])).values()]
}

// Sends to everyone in the room except the sender, who has already applied the change.
function broadcast(room: LiveRoom, sender: WSContext, message: object) {
  for (const socket of room.connections.keys()) {
    if (socket !== sender) socket.send(JSON.stringify(message))
  }
}

// A WebSocket message has no response, so nobody would hear about a failed save. We log it at least.
function logError(error: unknown) {
  console.error('Saving failed:', error)
}

// Saves of the same step run one after the other: on, off, on in quick succession must end as "on".
const saveQueues = new Map<string, Promise<void>>()
function queueSave(key: string, save: () => Promise<void>) {
  const next = (saveQueues.get(key) ?? Promise.resolve()).then(save).catch(logError)
  saveQueues.set(key, next)
  next.then(() => saveQueues.get(key) === next && saveQueues.delete(key))
}

function handle(roomId: string, room: LiveRoom, socket: WSContext, connection: Connection, command: Command) {
  if (command.type === 'step-set') {
    const { trackId, start, on } = command
    const steps = room.steps.get(trackId)
    // Only tracks of this room, and only steps the track has.
    if (steps === undefined || !Number.isInteger(start) || start < 0 || start >= steps || typeof on !== 'boolean') return
    broadcast(room, socket, { type: 'step-set', trackId, start, on, userId: connection.user.id })
    queueSave(`${trackId}:${start}`, () => setStep(trackId, start, on))
  }
  if (command.type === 'bpm' && Number.isFinite(command.bpm)) {
    const bpm = Math.round(Math.min(MAX_BPM, Math.max(MIN_BPM, command.bpm)))
    room.bpm = bpm
    broadcast(room, socket, { type: 'bpm', bpm, userId: connection.user.id })
    clearTimeout(bpmTimers.get(roomId))
    bpmTimers.set(roomId, setTimeout(() => {
      bpmTimers.delete(roomId)
      saveBpm(roomId, bpm).catch(logError)
    }, SAVE_DELAY))
  }
  // Not stored at all: the others only need to know where someone is pointing right now.
  if (command.type === 'hover') {
    connection.hover = command.hover ?? null
    broadcast(room, socket, { type: 'hover', connectionId: connection.id, hover: connection.hover })
  }
}

// Everything the newcomer needs in one message: the room, its tracks and notes, and who is there.
// Sent over the live connection itself, so nothing can change between loading and connecting,
// and a reconnect gets the full state again.
async function sendSnapshot(roomId: string, room: LiveRoom, socket: WSContext, connection: Connection) {
  const [stored, tracks] = await Promise.all([getRoom(roomId), listTracks(roomId)])
  const notes = await listNotes(tracks.map(track => track.id))
  for (const track of tracks) room.steps.set(track.id, track.steps)
  connection.colorIndex = stored?.members.find(member => member.id === connection.user.id)?.colorIndex ?? 0
  const peers = [...room.connections.values()].filter(other => other !== connection).map(toPeer)
  const bpm = room.bpm ?? stored?.bpm
  socket.send(JSON.stringify({ type: 'snapshot', room: { ...stored, bpm }, tracks, notes, peers, connectionId: connection.id }))
  broadcast(room, socket, { type: 'join', ...toPeer(connection) })
}

// Runs once per connection. Login and membership were already checked by the middleware,
// because opening a WebSocket starts as a normal HTTP request (the handshake).
export function liveConnection(c: Context<Env>): WSEvents {
  const roomId = c.req.param('id')!
  const connection: Connection = { id: crypto.randomUUID(), user: c.get('user'), colorIndex: 0, hover: null }
  return {
    onOpen(_event, socket) {
      if (!liveRooms.has(roomId)) liveRooms.set(roomId, { connections: new Map(), steps: new Map() })
      const room = liveRooms.get(roomId)!
      room.connections.set(socket, connection)
      sendSnapshot(roomId, room, socket, connection).catch((error) => {
        console.error('Snapshot failed:', error)
        socket.close(1011, 'Snapshot failed')
      })
    },
    onMessage(event, socket) {
      const room = liveRooms.get(roomId)
      if (!room) return
      try {
        handle(roomId, room, socket, connection, JSON.parse(String(event.data)))
      }
      catch (error) {
        console.error('Invalid message:', error)
      }
    },
    // Whoever leaves takes their place in the list along. The last one out closes the room.
    onClose(_event, socket) {
      const room = liveRooms.get(roomId)
      room?.connections.delete(socket)
      if (room?.connections.size === 0) liveRooms.delete(roomId)
      else if (room) broadcast(room, socket, { type: 'leave', connectionId: connection.id })
    },
  }
}
