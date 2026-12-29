import type { Cell, Clip, Message, Note, Pattern, Room, RoomMember, StoredTrack, Suggestion, Target, UploadedSound } from '~/types/room'

// Where someone is pointing in the grid right now. Never stored.
export type Hover = { trackId: string; start: number } | null

// What is played: one pattern in a loop, or the whole song.
export type PlayMode = { mode: 'pattern'; patternId: string } | { mode: 'song' }

// Every change in the room is a small command. The same commands go to the server
// and from there to everyone else who has the room open. Notes, suggestions, lengths
// and locks always name the pattern they belong to.
export type RoomCommand =
  | { type: 'step-set'; patternId: string; trackId: string; start: number; pitch: number; on: boolean; length?: number; velocity?: number; muted?: boolean }
  | { type: 'bpm'; bpm: number }
  | { type: 'hover'; hover: Hover }
  | { type: 'view'; patternId: string }
  | { type: 'claim' | 'release'; trackId: string }
  | { type: 'lock'; patternId: string; trackId?: string; locked: boolean }
  | { type: 'steps'; patternId: string; trackId: string; steps: number }
  | { type: 'suggest'; patternId: string; trackId: string; start: number; pitch: number; wanted: boolean | null }
  | { type: 'resolve'; patternId: string; trackId: string; accept: boolean }
  | { type: 'propose-play'; play: PlayMode }
  | { type: 'cancel-proposal' | 'stop-global' }
  | { type: 'object'; proposalId: string }
  | { type: 'time'; sent: number }
  | { type: 'add-track'; patternId: string; track: { id: string; name: string; sound: string; steps: number; volume?: number; pan?: number } }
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

// Playing for everyone: every client starts step 0 at startAt (server clock, ms).
export type GlobalPlay = { startAt: number; bpm: number; userId: string } & PlayMode
// A proposal to play for everyone; it applies at endsAt (server clock) unless most of the others object.
export type Proposal = { id: string; userId: string; endsAt: number; objections: string[]; play: PlayMode }

// Another window in the same room. Every window is its own connection, so one person can have several.
// patternId: the pattern it is looking at.
export type Peer = {
  connectionId: string
  userId: string
  name: string
  avatarUrl?: string
  colorIndex: number
  hover: Hover
  patternId?: string
}

// What the server sends: everything at once on connecting, then the commands of the others.
export type LiveMessage =
  | { type: 'snapshot'; room: Room; tracks: StoredTrack[]; patterns: Pattern[]; cells: Cell[]; notes: Note[]; suggestions: Suggestion[]; clips: Clip[]; sounds: UploadedSound[]; messages: Message[]; peers: Peer[]; connectionId: string; proposal: Proposal | null; global: GlobalPlay | null }
  // Decided by the server, applied by everyone (the sender too): who owns a track, the patterns, lengths and locks.
  | { type: 'member'; member: RoomMember }
  | { type: 'track'; track: StoredTrack }
  | { type: 'track-removed'; trackId: string }
  | { type: 'pattern'; pattern: Pattern; cells?: Cell[]; notes?: Note[] }
  | { type: 'pattern-removed'; patternId: string }
  | { type: 'cell'; cell: Cell }
  | { type: 'suggestion'; patternId: string; trackId: string; start: number; pitch: number; suggestion: Suggestion | null }
  | { type: 'resolved'; patternId: string; trackId: string; accept: boolean; suggestions: Suggestion[] }
  | { type: 'proposal'; proposal: Proposal | null; outcome?: 'started' | 'rejected' | 'cancelled' }
  | { type: 'global'; play: GlobalPlay | null; userId?: string }
  | { type: 'time'; sent: number; server: number }
  | { type: 'sound'; sound: UploadedSound }
  | { type: 'step-set'; patternId: string; trackId: string; start: number; pitch: number; on: boolean; length?: number; velocity?: number; muted?: boolean; userId: string }
  | { type: 'clip'; clip: Clip }
  | { type: 'clip-removed'; clipId: string }
  | { type: 'message'; message: Message }
  | { type: 'message-removed'; messageId: string }
  | { type: 'bpm'; bpm: number; userId: string }
  // Someone brought back a version (name: null = a backup); the new state came just before, as a snapshot.
  | { type: 'restored'; name: string | null; userId: string }
  | { type: 'hover'; connectionId: string; hover: Hover }
  | { type: 'view'; connectionId: string; patternId: string }
  | ({ type: 'join' } & Peer)
  | { type: 'leave'; connectionId: string }
