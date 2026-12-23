import type { WSContext } from 'hono/ws'
import { setStep } from '../storage/music.js'
import { deleteSuggestion } from '../storage/ownership.js'
import { saveBpm } from '../storage/rooms.js'
import { retempo } from './global.js'
import { broadcast, type Connection, type Hover, isPitch, isStep, type LiveRoom, logError, queueSave } from './state.js'

const MIN_BPM = 40
const MAX_BPM = 240
// The tempo is stored only once nobody changed it for SAVE_DELAY; dragging a slider sends many values.
const SAVE_DELAY = 300
const bpmTimers = new Map<string, ReturnType<typeof setTimeout>>()

// Returns false if the change is not allowed: then the sender has to be set right.
export function handleStep(room: LiveRoom, socket: WSContext, connection: Connection, trackId: string, start: number, pitch: number, on: boolean) {
  const rules = room.tracks.get(trackId)
  if (!isStep(rules, start) || !isPitch(rules, pitch) || typeof on !== 'boolean') return true
  const isOwner = rules.ownerId === connection.user.id
  // A locked track only changes through its owner; everyone else can only suggest.
  if (rules.locked && !isOwner) return false
  broadcast(room, socket, { type: 'step-set', trackId, start, pitch, on, userId: connection.user.id })
  queueSave(`${trackId}:${start}:${pitch}`, () => setStep(trackId, start, on, pitch))
  // The owner editing a step decides about a suggestion for it as well.
  if (rules.locked) {
    broadcast(room, null, { type: 'suggestion', trackId, start, pitch, suggestion: null })
    queueSave(`suggestion:${trackId}:${start}:${pitch}`, () => deleteSuggestion(trackId, start, pitch))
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

// Not stored at all: the others only need to know where someone is pointing right now.
export function handleHover(room: LiveRoom, socket: WSContext, connection: Connection, hover: Hover) {
  connection.hover = hover ?? null
  broadcast(room, socket, { type: 'hover', connectionId: connection.id, hover: connection.hover })
}
