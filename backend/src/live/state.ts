import type { WSContext } from 'hono/ws'
import { DEFAULT_PITCH } from '../storage/music.js'
import type { Member } from '../storage/rooms.js'
import { MELODIC_SOUNDS } from '../templates.js'

// Where someone is pointing in the grid right now. Never stored.
export type Hover = { trackId: string; start: number } | null
// Every browser window is its own connection, with its own id.
export type Connection = { id: string; user: Member; colorIndex: number; hover: Hover }
// What the server has to know about a track to check commands without asking the database.
export type TrackRules = { steps: number; sound: string; ownerId?: string; locked: boolean }
// Playing for everyone: all clients start step 0 at startAt (server clock, ms) in this tempo.
export type GlobalPlay = { startAt: number; bpm: number; userId: string }
// A proposal to play for everyone. It applies at endsAt unless most of the others object first.
export type Proposal = { id: string; userId: string; endsAt: number; objections: Set<string>; timer: ReturnType<typeof setTimeout> }
// Everyone who has one room open right now, the rules of its tracks, the tempo that may not be stored yet,
// and what is played for everyone. Playing together is never stored: it ends when the last one leaves.
export type LiveRoom = {
  id: string
  connections: Map<WSContext, Connection>
  tracks: Map<string, TrackRules>
  bpm?: number
  global?: GlobalPlay
  proposal?: Proposal
}

export const liveRooms = new Map<string, LiveRoom>()

// What the others get to know about a connection.
export function toPeer({ id, user, colorIndex, hover }: Connection) {
  return { connectionId: id, userId: user.id, name: user.name, avatarUrl: user.avatarUrl, colorIndex, hover }
}

// Who is in a room right now, each person once, even with several windows open. For the overview.
export function liveMembers(roomId: string): Member[] {
  const users = [...(liveRooms.get(roomId)?.connections.values() ?? [])].map(connection => connection.user)
  return [...new Map(users.map(user => [user.id, user])).values()]
}

// Sends to everyone in the room except the sender, who has already applied the change.
// Without a sender it goes to everyone: for decisions only the server can make (who owns what).
export function broadcast(room: LiveRoom, sender: WSContext | null, message: object) {
  for (const socket of room.connections.keys()) {
    if (socket !== sender) socket.send(JSON.stringify(message))
  }
}

// A WebSocket message has no response, so nobody would hear about a failed save. We log it at least.
export function logError(error: unknown) {
  console.error('Saving failed:', error)
}

// Saves of the same step run one after the other: on, off, on in quick succession must end as "on".
const saveQueues = new Map<string, Promise<void>>()
export function queueSave(key: string, save: () => Promise<unknown>) {
  const next = (saveQueues.get(key) ?? Promise.resolve()).then(save).then(() => {}, logError)
  saveQueues.set(key, next)
  next.then(() => saveQueues.get(key) === next && saveQueues.delete(key))
}

export function isStep(rules: TrackRules | undefined, start: unknown): rules is TrackRules {
  return rules !== undefined && Number.isInteger(start) && (start as number) >= 0 && (start as number) < rules.steps
}

// The people in the room, each once, even with several windows open.
export function presentUserIds(room: LiveRoom) {
  return new Set([...room.connections.values()].map(connection => connection.user.id))
}

// A melodic track takes any MIDI pitch; a drum track only its one pitch.
export function isPitch(rules: TrackRules, pitch: unknown): pitch is number {
  if (!(MELODIC_SOUNDS as readonly string[]).includes(rules.sound)) return pitch === DEFAULT_PITCH
  return Number.isInteger(pitch) && (pitch as number) >= 0 && (pitch as number) <= 127
}
