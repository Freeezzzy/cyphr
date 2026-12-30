import { insertTrack, moveTrack } from '../storage/music.js'
import { changeTrack, deleteTrack, setTrackSound } from '../storage/ownership.js'
import { SAMPLE_SOUNDS } from '../samples.js'
import { soundInRoom } from '../storage/sounds.js'
import { STOCK_SOUNDS } from '../templates.js'
import { announce } from './ownership.js'
import { setCell } from './patterns.js'
import { broadcast, type Connection, type LiveRoom, logError } from './state.js'

// Adding, cloning, renaming and deleting tracks, their sound and their knobs. Like ownership,
// decided by the server: everyone, the sender included, applies the track the server sends back.
const MAX_TRACKS = 16
const MAX_STEPS = 64
const MAX_NAME = 24

// volume and pan only for a clone, which takes the knobs of its original.
export type NewTrack = { id: string; name: string; sound: string; steps: number; volume?: number; pan?: number }

// A sound is a stock sound or a recorded one by name, or a sound uploaded to this room by its id.
async function isSound(room: LiveRoom, sound: unknown) {
  if (typeof sound !== 'string') return false
  return (STOCK_SOUNDS as readonly string[]).includes(sound) || SAMPLE_SOUNDS.has(sound) || soundInRoom(room.id, sound)
}

// The new track gets its length in the pattern its owner is looking at; elsewhere it starts with 16 steps.
export function handleAddTrack(room: LiveRoom, connection: Connection, track: NewTrack, patternId: string) {
  const name = typeof track?.name === 'string' ? track.name.trim().slice(0, MAX_NAME) : ''
  const valid = typeof track.id === 'string' && !room.tracks.has(track.id) && name
    && Number.isInteger(track.steps) && track.steps >= 1 && track.steps <= MAX_STEPS
  if (!valid || !room.patterns.has(patternId) || room.tracks.size >= MAX_TRACKS) return
  isSound(room, track.sound)
    .then(ok => (ok ? insertTrack(room.id, connection.user.id, { id: track.id, name, sound: track.sound, ...knobs(track) }) : undefined))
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

// Only valid knob values pass; anything else is left out.
function knobs(change: { volume?: unknown; pan?: unknown }) {
  const result: { volume?: number; pan?: number } = {}
  if (Number.isInteger(change.volume) && (change.volume as number) >= 0 && (change.volume as number) <= 100) result.volume = change.volume as number
  if (Number.isInteger(change.pan) && (change.pan as number) >= -100 && (change.pan as number) <= 100) result.pan = change.pan as number
  return result
}

// Renaming a track and turning its knobs: its owner only.
export function handleChangeTrack(room: LiveRoom, connection: Connection, trackId: string, change: { name?: unknown; volume?: unknown; pan?: unknown }) {
  if (room.tracks.get(trackId)?.ownerId !== connection.user.id) return
  const name = typeof change.name === 'string' ? change.name.trim().slice(0, MAX_NAME) : ''
  const changes = { ...knobs(change), ...(name && { name }) }
  if (!Object.keys(changes).length) return
  changeTrack(trackId, connection.user.id, changes).then(track => announce(room, track)).catch(logError)
}

// Moving a track up or down in the channel rack (Alt+↑/↓ as in FL). The order belongs to everyone,
// like the song: anyone may change it, and the last change wins.
export function handleMoveTrack(room: LiveRoom, trackId: string, by: unknown) {
  if (!room.tracks.has(trackId) || (by !== -1 && by !== 1)) return
  moveTrack(room.id, trackId, by).then(tracks => tracks.forEach(track => announce(room, track))).catch(logError)
}

// Deleting a track: its owner only. Everyone drops it with its notes in every pattern.
export function handleDeleteTrack(room: LiveRoom, connection: Connection, trackId: string) {
  if (room.tracks.get(trackId)?.ownerId !== connection.user.id) return
  deleteTrack(trackId, connection.user.id)
    .then((deleted) => {
      if (!deleted) return
      room.tracks.delete(trackId)
      for (const key of room.cells.keys()) if (key.endsWith(`:${trackId}`)) room.cells.delete(key)
      broadcast(room, null, { type: 'track-removed', trackId })
    })
    .catch(logError)
}
