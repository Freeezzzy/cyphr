import type { Template } from '../templates.js'
import { check, checkList, supabase } from './client.js'

// A track is the same in every pattern; its length and lock live per pattern (see patterns.ts).
// ownerId: who owns the track; missing = free. volume 0–100 and pan -100–100: the channel's knobs.
export type Track = { id: string; name: string; sound: string; position: number; ownerId?: string; volume: number; pan: number }
// A note is identified by its pattern, its track, its step (start) and its pitch. muted: silenced with
// the mute tool of the piano roll.
export type Note = { patternId: string; trackId: string; start: number; pitch: number; length: number; velocity: number; muted: boolean }

export type TrackRow = { id: string; name: string; sound: string; position: number; owner_id: string | null; volume: number; pan: number }
export type NoteRow = { pattern_id: string; track_id: string; start: number; pitch: number; length: number; velocity: number; muted: boolean }

export const DEFAULT_PITCH = 60
export const DEFAULT_VELOCITY = 100
export const DEFAULT_STEPS = 16
export const DEFAULT_VOLUME = 80
export const TRACK_COLUMNS = 'id, name, sound, position, owner_id, volume, pan'
export const NOTE_COLUMNS = 'pattern_id, track_id, start, pitch, length, velocity, muted'

export function toTrack(row: TrackRow): Track {
  return { id: row.id, name: row.name, sound: row.sound, position: row.position, ownerId: row.owner_id ?? undefined, volume: row.volume, pan: row.pan }
}

export function toNote(row: NoteRow): Note {
  return { patternId: row.pattern_id, trackId: row.track_id, start: row.start, pitch: row.pitch, length: row.length, velocity: row.velocity, muted: row.muted }
}

export async function listTracks(roomId: string) {
  const rows = checkList(await supabase.from('tracks').select(TRACK_COLUMNS).eq('room_id', roomId).order('position'))
  return rows.map(toTrack)
}

// Moves a track one place up (-1) or down (1) in the channel rack: it swaps places with its neighbour.
// Returns both tracks with their new places, or nothing at the top or bottom end.
export async function moveTrack(roomId: string, trackId: string, by: -1 | 1) {
  const tracks = await listTracks(roomId)
  const at = tracks.findIndex(track => track.id === trackId)
  const track = tracks[at]
  const other = tracks[at + by]
  if (!track || !other) return []
  check(await supabase.from('tracks').update({ position: other.position }).eq('id', track.id))
  check(await supabase.from('tracks').update({ position: track.position }).eq('id', other.id))
  return [{ ...track, position: other.position }, { ...other, position: track.position }]
}

// Supabase answers with at most 1000 rows, and a full room has more notes: they are read page by page,
// in a fixed order, so no note is missed or comes twice.
const PAGE = 1000
export async function listNotes(patternIds: string[]) {
  const notes: Note[] = []
  while (true) {
    const rows = checkList(await supabase.from('notes').select(NOTE_COLUMNS).in('pattern_id', patternIds)
      .order('pattern_id').order('track_id').order('start').order('pitch').range(notes.length, notes.length + PAGE - 1))
    notes.push(...rows.map(toNote))
    if (rows.length < PAGE) return notes
  }
}

// Fills a new room from a style: its tracks and one pattern with the basic beat.
// A real style becomes the pattern "Beat", already placed at the start of the song;
// the empty style gives an empty "Pattern 1" and an empty song.
export async function insertTemplate(roomId: string, template: Template, creatorId: string) {
  const patternId = crypto.randomUUID()
  const empty = template.tracks.every(track => !track.notes.length)
  check(await supabase.from('patterns').insert({ id: patternId, room_id: roomId, name: empty ? 'Pattern 1' : 'Beat', creator_id: creatorId, position: 0 }))
  const tracks = template.tracks.map((track, position) => ({ id: crypto.randomUUID(), room_id: roomId, name: track.name, sound: track.sound, position, volume: track.volume ?? DEFAULT_VOLUME }))
  check(await supabase.from('tracks').insert(tracks))
  const cells = template.tracks.map((track, i) => ({ pattern_id: patternId, track_id: tracks[i]!.id, steps: track.steps }))
  check(await supabase.from('pattern_tracks').insert(cells))
  const notes = template.tracks.flatMap((track, i) =>
    track.notes.map((note) => {
      const [start, pitch, length] = typeof note === 'number' ? [note, DEFAULT_PITCH, 1] : note
      return { pattern_id: patternId, track_id: tracks[i]!.id, start, pitch, length }
    }))
  if (notes.length) check(await supabase.from('notes').insert(notes))
  if (!empty) check(await supabase.from('clips').insert({ id: crypto.randomUUID(), room_id: roomId, pattern_id: patternId, lane: 0, bar: 0, user_id: creatorId }))
}

// A track someone added to the room (or cloned), at the end. Whoever adds it owns it.
export async function insertTrack(roomId: string, ownerId: string, track: { id: string; name: string; sound: string; volume?: number; pan?: number }) {
  const last = check(await supabase.from('tracks').select('position').eq('room_id', roomId).order('position', { ascending: false }).limit(1).maybeSingle())
  const row = { ...track, room_id: roomId, owner_id: ownerId, position: (last?.position ?? -1) + 1 }
  return toTrack(check(await supabase.from('tracks').insert(row).select(TRACK_COLUMNS).single()) as TrackRow)
}

// Sets, changes or clears one note. A note is found by its step and pitch, so setting it twice
// only overwrites its length, velocity and mute: two people clicking the same step at the same moment
// cannot create a second note.
export async function setStep(patternId: string, trackId: string, start: number, on: boolean, pitch = DEFAULT_PITCH, length = 1, velocity = DEFAULT_VELOCITY, muted = false) {
  const note = { pattern_id: patternId, track_id: trackId, start, pitch }
  if (on) check(await supabase.from('notes').upsert({ ...note, length, velocity, muted }, { onConflict: 'pattern_id,track_id,start,pitch' }))
  else check(await supabase.from('notes').delete().match(note))
}
