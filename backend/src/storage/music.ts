import type { Template } from '../templates.js'
import { check, checkList, supabase } from './client.js'

// ownerId: who owns the track; missing = free. locked: only the owner may change it, the others suggest.
export type Track = { id: string; name: string; sound: string; steps: number; position: number; ownerId?: string; locked: boolean }
// A note is identified by its track, its step (start) and its pitch.
export type Note = { trackId: string; start: number; pitch: number; length: number; velocity: number }

export type TrackRow = { id: string; name: string; sound: string; steps: number; position: number; owner_id: string | null; locked: boolean }
type NoteRow = { track_id: string; start: number; pitch: number; length: number; velocity: number }

export const DEFAULT_PITCH = 60
export const TRACK_COLUMNS = 'id, name, sound, steps, position, owner_id, locked'

export function toTrack(row: TrackRow): Track {
  return { id: row.id, name: row.name, sound: row.sound, steps: row.steps, position: row.position, ownerId: row.owner_id ?? undefined, locked: row.locked }
}

function toNote(row: NoteRow): Note {
  return { trackId: row.track_id, start: row.start, pitch: row.pitch, length: row.length, velocity: row.velocity }
}

export async function listTracks(roomId: string) {
  const rows = checkList(await supabase.from('tracks').select(TRACK_COLUMNS).eq('room_id', roomId).order('position'))
  return rows.map(toTrack)
}

export async function listNotes(trackIds: string[]) {
  const rows = checkList(await supabase.from('notes').select('track_id, start, pitch, length, velocity').in('track_id', trackIds))
  return rows.map(toNote)
}

// Fills a new room with the tracks and the basic pattern of a drum style.
export async function insertTemplate(roomId: string, template: Template) {
  const tracks = template.tracks.map((track, position) => ({
    id: crypto.randomUUID(),
    room_id: roomId,
    name: track.name,
    sound: track.sound,
    steps: track.steps,
    position,
  }))
  check(await supabase.from('tracks').insert(tracks))
  const notes = template.tracks.flatMap((track, position) =>
    track.notes.map(start => ({ track_id: tracks[position]!.id, start, pitch: DEFAULT_PITCH })))
  if (notes.length) check(await supabase.from('notes').insert(notes))
}

// A track someone added to the room, at the end. Whoever adds it owns it.
export async function insertTrack(roomId: string, ownerId: string, track: { id: string; name: string; sound: string; steps: number }) {
  const last = check(await supabase.from('tracks').select('position').eq('room_id', roomId).order('position', { ascending: false }).limit(1).maybeSingle())
  const row = { ...track, room_id: roomId, owner_id: ownerId, position: (last?.position ?? -1) + 1 }
  return toTrack(check(await supabase.from('tracks').insert(row).select(TRACK_COLUMNS).single()) as TrackRow)
}

// Sets or clears one step. Both are idempotent: setting a set step or clearing an empty one changes nothing,
// so two people clicking the same step at the same moment cannot create a second note.
export async function setStep(trackId: string, start: number, on: boolean, pitch = DEFAULT_PITCH) {
  const note = { track_id: trackId, start, pitch }
  if (on) check(await supabase.from('notes').upsert(note, { ignoreDuplicates: true }))
  else check(await supabase.from('notes').delete().match(note))
}
