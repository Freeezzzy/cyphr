import { MELODIC_SOUNDS } from '../templates.js'
import { check, checkList, supabase } from './client.js'
import { type ClipRow, toClip } from './clips.js'
import { type NoteRow, toNote, toTrack, type TrackRow } from './music.js'
import { type CellRow, type PatternRow, toCell, toPattern } from './patterns.js'

// Saved states of a room. Saving and restoring are functions in the database (see schema.sql):
// each touches five tables, and there it happens completely or not at all.
// tracks, patterns: how many there are. automatic: the backup made before restoring.
export type Version = { id: string; name: string; userId?: string; automatic: boolean; bpm: number; tracks: number; patterns: number; createdAt: string }

type VersionRow = { id: string; name: string; user_id: string | null; automatic: boolean; bpm: number; tracks: number; patterns: number; created_at: string }
type Content = { tracks: TrackRow[]; patterns: PatternRow[]; cells: CellRow[]; notes: NoteRow[]; clips: ClipRow[] }

const COLUMNS = 'id, name, user_id, automatic, bpm, tracks, patterns, created_at'

function toVersion(row: VersionRow): Version {
  return { id: row.id, name: row.name, userId: row.user_id ?? undefined, automatic: row.automatic, bpm: row.bpm, tracks: row.tracks, patterns: row.patterns, createdAt: row.created_at }
}

// Newest first.
export async function listVersions(roomId: string) {
  const rows = checkList(await supabase.from('versions').select(COLUMNS).eq('room_id', roomId).order('created_at', { ascending: false }))
  return rows.map(toVersion)
}

export async function getVersion(roomId: string, id: string) {
  const row = check(await supabase.from('versions').select(COLUMNS).eq('room_id', roomId).eq('id', id).maybeSingle())
  return row ? toVersion(row) : undefined
}

// What is in a version, in the same form as the live room, to listen to it.
export async function getVersionContent(roomId: string, id: string) {
  const row = check(await supabase.from('versions').select('bpm, content').eq('room_id', roomId).eq('id', id).maybeSingle())
  if (!row) return undefined
  const { tracks, patterns, cells, notes, clips } = row.content as Content
  return { bpm: row.bpm as number, tracks: tracks.map(toTrack), patterns: patterns.map(toPattern), cells: cells.map(toCell), notes: notes.map(toNote), clips: clips.map(toClip) }
}

// Returns false if the room already has as many versions as it may have.
export async function saveVersion(roomId: string, userId: string, name: string) {
  return check(await supabase.rpc('save_version', { p_room: roomId, p_user: userId, p_name: name })) !== null
}

// Returns false if there is no such version in this room.
export async function restoreVersion(roomId: string, id: string, userId: string) {
  return check(await supabase.rpc('restore_version', { p_room: roomId, p_version: id, p_user: userId, p_backup_name: 'Backup', p_melodic: [...MELODIC_SOUNDS] })) === true
}

export async function deleteVersion(roomId: string, id: string) {
  check(await supabase.from('versions').delete().eq('room_id', roomId).eq('id', id))
}
