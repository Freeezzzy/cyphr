import type { WSContext } from 'hono/ws'
import { type Cell, deletePattern, insertPattern, saveCell, updatePattern } from '../storage/patterns.js'
import { broadcast, type CellRules, cellOf, type Connection, type LiveRoom, logError, mayEdit, queueSave } from './state.js'

// Patterns belong to everyone in the room: anyone may add, copy, rename, size and delete them.
// The server applies and announces each change; everyone, the sender included, applies what it sends.
const MAX_PATTERNS = 64
const MAX_NAME = 24
const MAX_BARS = 16
const MAX_STEPS = 64

function cleanName(name: unknown) {
  return typeof name === 'string' ? name.trim().slice(0, MAX_NAME) : ''
}

// Stores a track's length and lock in a pattern and tells everyone.
export function setCell(room: LiveRoom, patternId: string, trackId: string, rules: CellRules, shortened = false) {
  room.cells.set(`${patternId}:${trackId}`, rules)
  const cell: Cell = { patternId, trackId, ...rules }
  broadcast(room, null, { type: 'cell', cell })
  queueSave(`cell:${patternId}:${trackId}`, () => saveCell(cell, shortened))
}

export function handlePatternAdd(room: LiveRoom, connection: Connection, pattern: { id: string; name: string }, copyOf?: string) {
  const name = cleanName(pattern?.name)
  if (typeof pattern.id !== 'string' || room.patterns.has(pattern.id) || !name || room.patterns.size >= MAX_PATTERNS) return
  if (copyOf !== undefined && !room.patterns.has(copyOf)) return
  room.patterns.add(pattern.id)
  insertPattern(room.id, connection.user.id, { id: pattern.id, name }, copyOf)
    .then(({ pattern, cells, notes }) => {
      for (const cell of cells) room.cells.set(`${cell.patternId}:${cell.trackId}`, { steps: cell.steps, locked: cell.locked })
      broadcast(room, null, { type: 'pattern', pattern, cells, notes })
    })
    .catch((error) => {
      room.patterns.delete(pattern.id)
      logError(error)
    })
}

// bars: null = as long as the notes in it.
export function handlePatternChange(room: LiveRoom, patternId: string, changes: { name?: unknown; bars?: unknown }) {
  if (!room.patterns.has(patternId)) return
  const update: { name?: string; bars?: number | null } = {}
  if (changes.name !== undefined) update.name = cleanName(changes.name) || undefined
  if (changes.bars === null || (Number.isInteger(changes.bars) && (changes.bars as number) >= 1 && (changes.bars as number) <= MAX_BARS)) update.bars = changes.bars as number | null
  if (update.name === undefined && update.bars === undefined) return
  updatePattern(patternId, update).then(pattern => pattern && broadcast(room, null, { type: 'pattern', pattern })).catch(logError)
}

// The last pattern stays: the channel rack always needs one to show.
export function handlePatternDelete(room: LiveRoom, patternId: string) {
  if (!room.patterns.has(patternId) || room.patterns.size <= 1) return
  room.patterns.delete(patternId)
  for (const key of room.cells.keys()) if (key.startsWith(`${patternId}:`)) room.cells.delete(key)
  for (const [id, clip] of room.clips) if (clip.patternId === patternId) room.clips.delete(id)
  broadcast(room, null, { type: 'pattern-removed', patternId })
  deletePattern(patternId).catch(logError)
}

// The step tool: whoever may edit the track in this pattern sets its length there.
export function handleSteps(room: LiveRoom, connection: Connection, patternId: string, trackId: string, steps: number) {
  const track = room.tracks.get(trackId)
  const cell = cellOf(room, patternId, trackId)
  if (!track || !cell || !Number.isInteger(steps) || steps < 1 || steps > MAX_STEPS || !mayEdit(track, cell, connection.user.id)) return
  setCell(room, patternId, trackId, { ...cell, steps }, steps < cell.steps)
}

// The owner locks or releases one track in one pattern, or (trackId missing) all of their tracks in it.
export function handleLock(room: LiveRoom, connection: Connection, patternId: string, trackId: string | undefined, locked: boolean) {
  if (typeof locked !== 'boolean') return
  for (const [id, track] of room.tracks) {
    if (track.ownerId !== connection.user.id || (trackId !== undefined && id !== trackId)) continue
    const cell = cellOf(room, patternId, id)
    if (cell && cell.locked !== locked) setCell(room, patternId, id, { ...cell, locked })
  }
}

// Which pattern a window is looking at, so the others see who works where. Never stored.
export function handleView(room: LiveRoom, socket: WSContext, connection: Connection, patternId: string) {
  if (!room.patterns.has(patternId)) return
  connection.patternId = patternId
  connection.hover = null
  broadcast(room, socket, { type: 'view', connectionId: connection.id, patternId })
}
