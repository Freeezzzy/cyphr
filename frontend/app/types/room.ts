// Someone who may open a room. Rooms and users are n:m.
export interface Member {
  id: string
  name: string
  avatarUrl?: string
}

// colorIndex: this person's color in this room, handed out once on joining and never changed.
export interface RoomMember extends Member {
  colorIndex: number
}

export interface Room {
  id: string
  name: string
  bpm: number
  createdAt: string
  members: RoomMember[]
  // Only in the overview: who is in the room right now.
  live?: Member[]
}

// What someone sees who opens an invite link. joined: they are a member already.
export interface Invitation {
  roomId: string
  name: string
  members: RoomMember[]
  joined: boolean
  full: boolean
}

// One instrument line of the room, the same in every pattern. ownerId: who owns it; missing = free.
export interface StoredTrack {
  id: string
  name: string
  sound: string
  position: number
  ownerId?: string
  // The channel's knobs: volume 0–100 (%), pan -100 (left) to 100 (right).
  volume: number
  pan: number
}

// A track as the channel rack shows it, in the pattern I am looking at: its length there
// (tracks of different length loop against each other) and whether its owner locked it there
// (then everyone else only suggests). A free track is never locked.
export interface Track extends StoredTrack {
  steps: number
  locked: boolean
}

// A part of the song, e.g. "Drums" or "Melodie". bars: the length someone set; missing = as long as its notes.
export interface Pattern {
  id: string
  name: string
  creatorId?: string
  bars?: number
  position: number
}

// A track within one pattern: its length and lock there. A missing cell means 16 steps, locked.
export interface Cell {
  patternId: string
  trackId: string
  steps: number
  locked: boolean
}

// A pattern placed in the song: on a lane, from a bar on (both counted from 0). userId: who placed it.
export interface Clip {
  id: string
  patternId: string
  lane: number
  bar: number
  // How many bars it lasts; null or missing = as long as its pattern (longer repeats the pattern).
  length?: number | null
  // Silenced with the mute tool: it stays in the song but does not sound (for everyone).
  muted?: boolean
  userId?: string
}

// A proposed change to one step of a locked track: wanted = true sets it, false clears it.
export interface Suggestion {
  patternId: string
  trackId: string
  start: number
  pitch: number
  wanted: boolean
  userId: string
}

// A sound someone uploaded to the room. A track uses it by its id instead of a stock sound name.
export interface UploadedSound {
  id: string
  name: string
  ownerId?: string
  type: string
}

// What a comment hangs on.
export interface Target {
  kind: 'track' | 'pattern' | 'clip'
  id: string
}

// Something written in the room: without a target it belongs to the chat, with one it is a comment there.
// parentId: the comment this one answers. resolvedBy: who marked the comment as done; missing = open.
export interface Message {
  id: string
  userId: string
  text: string
  target?: Target
  parentId?: string
  resolvedBy?: string
  edited: boolean
  createdAt: string
}

// The stored unit. The step grid is only one way to show notes.
export interface Note {
  patternId: string
  trackId: string
  start: number
  pitch: number
  length: number
  velocity: number
  // Silenced with the mute tool of the piano roll: it stays but does not sound (for everyone).
  muted?: boolean
}

// A saved state of the room (see VersionsDialog). tracks, patterns: how many.
// automatic: the backup made before another version was restored.
export interface Version {
  id: string
  name: string
  userId?: string
  automatic: boolean
  bpm: number
  tracks: number
  patterns: number
  createdAt: string
}

// What is in a version, to listen to it.
export interface VersionContent {
  bpm: number
  tracks: StoredTrack[]
  patterns: Pattern[]
  cells: Cell[]
  notes: Note[]
  clips: Clip[]
}

// A style a new room can start from (see backend/src/templates.ts).
// A note is a step (drums) or [step, pitch, length] (melodic sounds).
export interface Template {
  id: string
  name: string
  bpm: number
  tracks: { name: string; sound: string; steps: number; notes: (number | [number, number, number])[]; volume?: number }[]
}
