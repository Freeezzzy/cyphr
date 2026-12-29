import { check, checkList, supabase } from './client.js'

// A pattern placed in the song: on a lane, from a bar on. length: how many bars it lasts
// (null = as long as the pattern; longer repeats the pattern). muted: silenced with the mute tool.
// userId: who placed it.
export type Clip = { id: string; patternId: string; lane: number; bar: number; length: number | null; muted: boolean; userId?: string }

export type ClipRow = { id: string; pattern_id: string; lane: number; bar: number; length: number | null; muted: boolean; user_id: string | null }

export function toClip(row: ClipRow): Clip {
  return { id: row.id, patternId: row.pattern_id, lane: row.lane, bar: row.bar, length: row.length, muted: row.muted, userId: row.user_id ?? undefined }
}

export async function listClips(roomId: string) {
  const rows = checkList(await supabase.from('clips').select('id, pattern_id, lane, bar, length, muted, user_id').eq('room_id', roomId))
  return rows.map(toClip)
}

// Placing, moving and resizing are the same: the clip with this id is now here, this long.
export async function saveClip(roomId: string, clip: Clip) {
  check(await supabase.from('clips').upsert({ id: clip.id, room_id: roomId, pattern_id: clip.patternId, lane: clip.lane, bar: clip.bar, length: clip.length, muted: clip.muted, user_id: clip.userId ?? null }))
}

export async function deleteClip(clipId: string) {
  check(await supabase.from('clips').delete().eq('id', clipId))
}
