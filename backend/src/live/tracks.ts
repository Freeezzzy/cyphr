import { insertTrack } from '../storage/music.js'
import { setTrackSound } from '../storage/ownership.js'
import { soundInRoom } from '../storage/sounds.js'
import { STOCK_SOUNDS } from '../templates.js'
import { announce } from './ownership.js'
import { setCell } from './patterns.js'
import { type Connection, type LiveRoom, logError } from './state.js'

// Adding tracks and choosing their sound. Like ownership, decided by the server: everyone,
// the sender included, applies the track the server sends back.
const MAX_TRACKS = 16
const MAX_STEPS = 64
const MAX_NAME = 24

export type NewTrack = { id: string; name: string; sound: string; steps: number }

// A sound is a stock sound by name, or a sound uploaded to this room by its id.
async function isSound(room: LiveRoom, sound: unknown) {
  if (typeof sound !== 'string') return false
  return (STOCK_SOUNDS as readonly string[]).includes(sound) || soundInRoom(room.id, sound)
}

// The new track gets its length in the pattern its owner is looking at; elsewhere it starts with 16 steps.
export function handleAddTrack(room: LiveRoom, connection: Connection, track: NewTrack, patternId: string) {
  const name = typeof track?.name === 'string' ? track.name.trim().slice(0, MAX_NAME) : ''
  const valid = typeof track.id === 'string' && !room.tracks.has(track.id) && name
    && Number.isInteger(track.steps) && track.steps >= 1 && track.steps <= MAX_STEPS
  if (!valid || !room.patterns.has(patternId) || room.tracks.size >= MAX_TRACKS) return
  isSound(room, track.sound)
    .then(ok => (ok ? insertTrack(room.id, connection.user.id, { id: track.id, name, sound: track.sound }) : undefined))
    .then((added) => {
      announce(room, added)
      if (added) setCell(room, patternId, added.id, { steps: track.steps, locked: true })
    })
    .catch(logError)
}

export function handleSetSound(room: LiveRoom, connection: Connection, trackId: string, sound: string) {
  if (room.tracks.get(trackId)?.ownerId !== connection.user.id) return
  isSound(room, sound)
    .then(ok => (ok ? setTrackSound(trackId, connection.user.id, sound) : undefined))
    .then(track => announce(room, track))
    .catch(logError)
}
