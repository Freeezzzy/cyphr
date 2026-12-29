import { check, checkList, supabase } from './client.js'
import { NOTE_COLUMNS, toNote } from './music.js'

// A part of the song. bars: the length someone set; missing = as long as its notes.
// creatorId gives it its color.
export type Pattern = { id: string; name: string; creatorId?: string; bars?: number; position: number }
// A track within one pattern: its length there, and whether its owner locked it there.
export type Cell = { patternId: string; trackId: string; steps: number; locked: boolean }

export type PatternRow = { id: string; name: string; creator_id: string | null; bars: number | null; position: number }
export type CellRow = { pattern_id: string; track_id: string; steps: number; locked: boolean }

const PATTERN_COLUMNS = 'id, name, creator_id, bars, position'

export function toPattern(row: PatternRow): Pattern {
  return { id: row.id, name: row.name, creatorId: row.creator_id ?? undefined, bars: row.bars ?? undefined, position: row.position }
}

export function toCell(row: CellRow): Cell {
  return { patternId: row.pattern_id, trackId: row.track_id, steps: row.steps, locked: row.locked }
}

export async function listPatterns(roomId: string) {
  const rows = checkList(await supabase.from('patterns').select(PATTERN_COLUMNS).eq('room_id', roomId).order('position'))
  return rows.map(toPattern)
}

export async function listCells(patternIds: string[]) {
  const rows = checkList(await supabase.from('pattern_tracks').select('pattern_id, track_id, steps, locked').in('pattern_id', patternIds))
  return rows.map(toCell)
}

// A new pattern at the end of the list. With copyOf it starts as a copy: the lengths, locks and notes
// of that pattern (not its open suggestions). Returns what the others need to show it.
export async function insertPattern(roomId: string, creatorId: string, pattern: { id: string; name: string }, copyOf?: string) {
  const last = check(await supabase.from('patterns').select('position').eq('room_id', roomId).order('position', { ascending: false }).limit(1).maybeSingle())
  const source = copyOf ? check(await supabase.from('patterns').select('bars').eq('id', copyOf).single()) : undefined
  const row = { id: pattern.id, room_id: roomId, name: pattern.name, creator_id: creatorId, bars: source?.bars ?? null, position: (last?.position ?? -1) + 1 }
  const created = toPattern(check(await supabase.from('patterns').insert(row).select(PATTERN_COLUMNS).single()) as PatternRow)
  if (!copyOf) return { pattern: created, cells: [], notes: [] }
  const cells = (await listCells([copyOf])).map(cell => ({ pattern_id: pattern.id, track_id: cell.trackId, steps: cell.steps, locked: cell.locked }))
  if (cells.length) check(await supabase.from('pattern_tracks').insert(cells))
  const notes = checkList(await supabase.from('notes').select(NOTE_COLUMNS).eq('pattern_id', copyOf)).map(note => ({ ...note, pattern_id: pattern.id }))
  if (notes.length) check(await supabase.from('notes').insert(notes))
  return { pattern: created, cells: cells.map(toCell), notes: notes.map(toNote) }
}

export async function updatePattern(patternId: string, changes: { name?: string; bars?: number | null }) {
  const row = check(await supabase.from('patterns').update(changes).eq('id', patternId).select(PATTERN_COLUMNS).maybeSingle())
  return row ? toPattern(row as PatternRow) : undefined
}

// The database deletes its notes, suggestions, track settings and clips along (on delete cascade).
export async function deletePattern(patternId: string) {
  check(await supabase.from('patterns').delete().eq('id', patternId))
}

// Saves the length and lock of a track in a pattern. A shorter track loses the notes and
// suggestions behind its new end: they would be silent and invisible.
export async function saveCell(cell: Cell, shortened = false) {
  check(await supabase.from('pattern_tracks').upsert({ pattern_id: cell.patternId, track_id: cell.trackId, steps: cell.steps, locked: cell.locked }))
  if (!shortened) return
  for (const table of ['notes', 'suggestions']) {
    check(await supabase.from(table).delete().eq('pattern_id', cell.patternId).eq('track_id', cell.trackId).gte('start', cell.steps))
  }
}

// Whoever claims a track starts with it locked in every pattern.
export async function lockEverywhere(trackId: string) {
  check(await supabase.from('pattern_tracks').update({ locked: true }).eq('track_id', trackId))
}
