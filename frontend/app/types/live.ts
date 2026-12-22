import type { Note, Room, Track } from '~/types/room'

// Where someone is pointing in the grid right now. Never stored.
export type Hover = { trackId: string; start: number } | null

// Every change in the room is a small command. The same commands go to the server
// and from there to everyone else who has the room open.
export type RoomCommand =
  | { type: 'step-set'; trackId: string; start: number; on: boolean }
  | { type: 'bpm'; bpm: number }
  | { type: 'hover'; hover: Hover }

// Another window in the same room. Every window is its own connection, so one person can have several.
export type Peer = {
  connectionId: string
  userId: string
  name: string
  avatarUrl?: string
  colorIndex: number
  hover: Hover
}

// What the server sends: everything at once on connecting, then the commands of the others.
export type LiveMessage =
  | { type: 'snapshot'; room: Room; tracks: Track[]; notes: Note[]; peers: Peer[]; connectionId: string }
  | { type: 'step-set'; trackId: string; start: number; on: boolean; userId: string }
  | { type: 'bpm'; bpm: number; userId: string }
  | { type: 'hover'; connectionId: string; hover: Hover }
  | ({ type: 'join' } & Peer)
  | { type: 'leave'; connectionId: string }
