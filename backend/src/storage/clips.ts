import { check, checkList, supabase } from './client.js'

// A pattern placed in the song: on a lane, from a bar on. length: how many bars it lasts
// (null = as long as the pattern; longer repeats the pattern). userId: who placed it.
export type Clip = { id: string; patternId: string; lane: number; bar: number; length: number | null; userId?: string }

type ClipRow = { id: string; pattern_id: string; lane: number; bar: number; length: number | null; user_id: string | null }

function toClip(row: ClipRow): Clip {
  return { id: row.id, patternId: row.pattern_id, lane: row.lane, bar: row.bar, length: row.length, userId: row.user_id ?? undefined }
}

export async function listClips(roomId: string) {
  const rows = checkList(await supabase.from('clips').select('id, pattern_id, lane, bar, length, user_id').eq('room_id', roomId))
  return rows.map(toClip)
}

// Placing, moving and resizing are the same: the clip with this id is now here, this long.
export async function saveClip(roomId: string, clip: Clip) {
  check(await supabase.from('clips').upsert({ id: clip.id, room_id: roomId, pattern_id: clip.patternId, lane: clip.lane, bar: clip.bar, length: clip.length, user_id: clip.userId ?? null }))
}

export async function deleteClip(clipId: string) {
  check(await supabase.from('clips').delete().eq('id', clipId))
}
