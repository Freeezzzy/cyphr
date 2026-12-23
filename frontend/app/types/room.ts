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

// One instrument line. steps is its own length: tracks of different length loop against each other.
// ownerId: who owns it; missing = free. locked: only the owner changes it, everyone else suggests.
export interface Track {
  id: string
  name: string
  sound: string
  steps: number
  position: number
  ownerId?: string
  locked: boolean
}

// A proposed change to one step of a locked track: wanted = true sets it, false clears it.
export interface Suggestion {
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

// The stored unit. The step grid is only one way to show notes.
export interface Note {
  trackId: string
  start: number
  pitch: number
  length: number
  velocity: number
}

// A drum style a new room can start from (see backend/src/templates.ts).
export interface Template {
  id: string
  name: string
  bpm: number
  tracks: { name: string; sound: string; steps: number; notes: number[] }[]
}
