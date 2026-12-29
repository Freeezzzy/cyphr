import type { WSContext } from 'hono/ws'
import { setStep } from '../storage/music.js'
import { deleteSuggestion } from '../storage/ownership.js'
import { saveBpm } from '../storage/rooms.js'
import { retempo } from './global.js'
import { broadcast, cellOf, type Connection, type Hover, isPitch, isStep, type LiveRoom, logError, mayEdit, queueSave } from './state.js'

const MIN_BPM = 40
const MAX_BPM = 240
// The tempo is stored only once nobody changed it for SAVE_DELAY; dragging a slider sends many values.
const SAVE_DELAY = 300
const bpmTimers = new Map<string, ReturnType<typeof setTimeout>>()

// A note lasts at least one step and at most to the end of its track; velocity as in MIDI, 1–127.
function isNote(steps: number, start: number, length: unknown, velocity: unknown) {
  return Number.isInteger(length) && (length as number) >= 1 && start + (length as number) <= steps
    && Number.isInteger(velocity) && (velocity as number) >= 1 && (velocity as number) <= 127
}

// Sets, changes (length, velocity, mute) or clears one note.
// Returns false if the change is not allowed: then the sender has to be set right.
export function handleStep(room: LiveRoom, socket: WSContext, connection: Connection, patternId: string, trackId: string, start: number, pitch: number, on: boolean, length: number, velocity: number, muted: boolean) {
  const track = room.tracks.get(trackId)
  const cell = cellOf(room, patternId, trackId)
  if (!track || !isStep(cell, start) || !isPitch(track, pitch) || typeof on !== 'boolean' || !isNote(cell.steps, start, length, velocity)) return true
  // A track its owner locked in this pattern only changes through its owner; everyone else can only suggest.
  if (!mayEdit(track, cell, connection.user.id)) return false
  broadcast(room, socket, { type: 'step-set', patternId, trackId, start, pitch, on, length, velocity, muted, userId: connection.user.id })
  queueSave(`${patternId}:${trackId}:${start}:${pitch}`, () => setStep(patternId, trackId, start, on, pitch, length, velocity, muted))
  // The owner editing a step decides about a suggestion for it as well.
  if (track.ownerId && cell.locked) {
    broadcast(room, null, { type: 'suggestion', patternId, trackId, start, pitch, suggestion: null })
    queueSave(`suggestion:${patternId}:${trackId}:${start}:${pitch}`, () => deleteSuggestion(patternId, trackId, start, pitch))
  }
  return true
}

export function handleBpm(room: LiveRoom, socket: WSContext, connection: Connection, value: number) {
  if (!Number.isFinite(value)) return
  const bpm = Math.round(Math.min(MAX_BPM, Math.max(MIN_BPM, value)))
  room.bpm = bpm
  broadcast(room, socket, { type: 'bpm', bpm, userId: connection.user.id })
  retempo(room)
  clearTimeout(bpmTimers.get(room.id))
  bpmTimers.set(room.id, setTimeout(() => {
    bpmTimers.delete(room.id)
    saveBpm(room.id, bpm).catch(logError)
  }, SAVE_DELAY))
}

// Stores a tempo that is still waiting (see SAVE_DELAY) right away.
export async function saveBpmNow(roomId: string, bpm: number | undefined) {
  if (!bpmTimers.has(roomId) || bpm === undefined) return
  clearTimeout(bpmTimers.get(roomId))
  bpmTimers.delete(roomId)
  await saveBpm(roomId, bpm)
}

// Not stored at all: the others only need to know where someone is pointing right now.
export function handleHover(room: LiveRoom, socket: WSContext, connection: Connection, hover: Hover) {
  connection.hover = hover ?? null
  broadcast(room, socket, { type: 'hover', connectionId: connection.id, hover: connection.hover })
}
