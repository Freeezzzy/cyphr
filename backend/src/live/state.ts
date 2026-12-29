import type { WSContext } from 'hono/ws'
import type { Clip } from '../storage/clips.js'
import { DEFAULT_PITCH, DEFAULT_STEPS } from '../storage/music.js'
import type { Member, RoomMember } from '../storage/rooms.js'
import { MELODIC_SOUNDS } from '../templates.js'

// Where someone is pointing in the grid right now. Never stored.
export type Hover = { trackId: string; start: number } | null
// Every browser window is its own connection, with its own id. patternId: the pattern it is looking at.
export type Connection = { id: string; user: Member; colorIndex: number; hover: Hover; patternId?: string }
// What the server has to know about a track to check commands without asking the database.
export type TrackRules = { sound: string; ownerId?: string }
// A track within one pattern: its length there, and whether its owner locked it there.
export type CellRules = { steps: number; locked: boolean }
// Playing for everyone: all clients start step 0 at startAt (server clock, ms) in this tempo,
// either one pattern in a loop or the whole song.
export type PlayMode = { mode: 'pattern'; patternId: string } | { mode: 'song' }
export type GlobalPlay = { startAt: number; bpm: number; userId: string } & PlayMode
// A proposal to play for everyone. It applies at endsAt unless most of the others object first.
export type Proposal = { id: string; userId: string; endsAt: number; objections: Set<string>; timer: ReturnType<typeof setTimeout>; play: PlayMode }
// Everyone who has one room open right now, the rules of its tracks and patterns, its clips,
// the tempo that may not be stored yet, and what is played for everyone.
// Playing together is never stored: it ends when the last one leaves.
export type LiveRoom = {
  id: string
  connections: Map<WSContext, Connection>
  tracks: Map<string, TrackRules>
  patterns: Set<string>
  // By `${patternId}:${trackId}`; a missing entry means the defaults (16 steps, locked).
  cells: Map<string, CellRules>
  clips: Map<string, Clip>
  bpm?: number
  global?: GlobalPlay
  proposal?: Proposal
  // A version is being restored: until everyone has the new state, changes are ignored.
  restoring?: boolean
}

export const liveRooms = new Map<string, LiveRoom>()

// What the others get to know about a connection.
export function toPeer({ id, user, colorIndex, hover, patternId }: Connection) {
  return { connectionId: id, userId: user.id, name: user.name, avatarUrl: user.avatarUrl, colorIndex, hover, patternId }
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

// Someone was added to the room: whoever has it open learns their name and color right away.
export function announceMember(roomId: string, member: RoomMember) {
  const room = liveRooms.get(roomId)
  if (room) broadcast(room, null, { type: 'member', member })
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

// Resolves once everything that is waiting to be saved right now is saved.
export async function savesDone() {
  await Promise.all(saveQueues.values())
}

// The rules of a track in a pattern, or undefined if either is not in this room.
export function cellOf(room: LiveRoom, patternId: unknown, trackId: unknown): CellRules | undefined {
  if (typeof patternId !== 'string' || typeof trackId !== 'string' || !room.patterns.has(patternId) || !room.tracks.has(trackId)) return undefined
  return room.cells.get(`${patternId}:${trackId}`) ?? { steps: DEFAULT_STEPS, locked: true }
}

// A free track everyone edits; an owned one only its owner, unless the owner released it in this pattern.
export function mayEdit(track: TrackRules, cell: CellRules, userId: string) {
  return !track.ownerId || track.ownerId === userId || !cell.locked
}

export function isStep(cell: CellRules | undefined, start: unknown): cell is CellRules {
  return cell !== undefined && Number.isInteger(start) && (start as number) >= 0 && (start as number) < cell.steps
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
