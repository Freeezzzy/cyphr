import type { WSContext } from 'hono/ws'
import { type Clip, deleteClip, saveClip } from '../storage/clips.js'
import { broadcast, type Connection, type LiveRoom, queueSave } from './state.js'

// The song belongs to everyone: anyone places, moves and removes clips, and the last change wins.
// Like steps, the sender has applied the change already; the others get it from here.
const MAX_LANES = 100
const MAX_BARS = 1000

function inRange(value: unknown, max: number): value is number {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) < max
}

// Placing a new clip, moving, resizing or muting one. A moved clip keeps the color of whoever placed it.
export function handleClipSet(room: LiveRoom, socket: WSContext, connection: Connection, clip: Clip) {
  if (typeof clip?.id !== 'string' || !room.patterns.has(clip.patternId) || !inRange(clip.lane, MAX_LANES) || !inRange(clip.bar, MAX_BARS)) return
  const length = clip.length ?? null
  if (length !== null && (!inRange(length, MAX_BARS + 1) || length < 1)) return
  const placed: Clip = { id: clip.id, patternId: clip.patternId, lane: clip.lane, bar: clip.bar, length, muted: clip.muted === true, userId: room.clips.get(clip.id)?.userId ?? connection.user.id }
  room.clips.set(placed.id, placed)
  broadcast(room, socket, { type: 'clip', clip: placed })
  queueSave(`clip:${placed.id}`, () => saveClip(room.id, placed))
}

export function handleClipRemove(room: LiveRoom, socket: WSContext, clipId: string) {
  if (!room.clips.delete(clipId)) return
  broadcast(room, socket, { type: 'clip-removed', clipId })
  queueSave(`clip:${clipId}`, () => deleteClip(clipId))
}
