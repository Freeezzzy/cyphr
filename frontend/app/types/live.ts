import type { Note, Room, Suggestion, Track, UploadedSound } from '~/types/room'

// Where someone is pointing in the grid right now. Never stored.
export type Hover = { trackId: string; start: number } | null

// Every change in the room is a small command. The same commands go to the server
// and from there to everyone else who has the room open.
export type RoomCommand =
  | { type: 'step-set'; trackId: string; start: number; pitch: number; on: boolean }
  | { type: 'bpm'; bpm: number }
  | { type: 'hover'; hover: Hover }
  | { type: 'claim' | 'release'; trackId: string }
  | { type: 'lock'; trackId: string; locked: boolean }
  | { type: 'suggest'; trackId: string; start: number; pitch: number; wanted: boolean | null }
  | { type: 'resolve'; trackId: string; accept: boolean }
  | { type: 'propose-play' | 'cancel-proposal' | 'stop-global' }
  | { type: 'object'; proposalId: string }
  | { type: 'time'; sent: number }
  | { type: 'add-track'; track: { id: string; name: string; sound: string; steps: number } }
  | { type: 'set-sound'; trackId: string; sound: string }

// Playing for everyone: every client starts step 0 at startAt (server clock, ms).
export type GlobalPlay = { startAt: number; bpm: number; userId: string }
// A proposal to play for everyone; it applies at endsAt (server clock) unless most of the others object.
export type Proposal = { id: string; userId: string; endsAt: number; objections: string[] }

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
  | { type: 'snapshot'; room: Room; tracks: Track[]; notes: Note[]; suggestions: Suggestion[]; sounds: UploadedSound[]; peers: Peer[]; connectionId: string; proposal: Proposal | null; global: GlobalPlay | null }
  // Decided by the server, applied by everyone (the sender too): who owns a track, is it locked.
  | { type: 'track'; track: Track }
  | { type: 'suggestion'; trackId: string; start: number; pitch: number; suggestion: Suggestion | null }
  | { type: 'resolved'; trackId: string; accept: boolean; suggestions: Suggestion[] }
  | { type: 'proposal'; proposal: Proposal | null; outcome?: 'started' | 'rejected' | 'cancelled' }
  | { type: 'global'; play: GlobalPlay | null; userId?: string }
  | { type: 'time'; sent: number; server: number }
  | { type: 'sound'; sound: UploadedSound }
  | { type: 'step-set'; trackId: string; start: number; pitch: number; on: boolean; userId: string }
  | { type: 'bpm'; bpm: number; userId: string }
  | { type: 'hover'; connectionId: string; hover: Hover }
  | ({ type: 'join' } & Peer)
  | { type: 'leave'; connectionId: string }
