import { check, checkList, supabase } from './client.js'

// Uploaded sounds: the file lies in Storage (bucket sounds, one folder per room), the rest in the table.
// The uploader owns the sound; every member of the room may use it on a track.
export type Sound = { id: string; name: string; ownerId?: string; type: string }

type SoundRow = { id: string; name: string; owner_id: string | null; type: string }

const BUCKET = 'sounds'

function toSound(row: SoundRow): Sound {
  return { id: row.id, name: row.name, ownerId: row.owner_id ?? undefined, type: row.type }
}

export async function listSounds(roomId: string) {
  const rows = checkList(await supabase.from('sounds').select('id, name, owner_id, type').eq('room_id', roomId).order('created_at'))
  return rows.map(toSound)
}

export async function soundInRoom(roomId: string, soundId: string) {
  const row = check(await supabase.from('sounds').select('id').eq('room_id', roomId).eq('id', soundId).maybeSingle())
  return !!row
}

// File first, then the row: a row never points to a missing file. If the row fails, the file goes again.
export async function saveSound(roomId: string, ownerId: string, name: string, file: File): Promise<Sound> {
  const id = crypto.randomUUID()
  const path = `${roomId}/${id}`
  check(await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type }))
  const { error } = await supabase.from('sounds').insert({ id, room_id: roomId, name, owner_id: ownerId, type: file.type })
  if (error) {
    await supabase.storage.from(BUCKET).remove([path])
    throw new Error(error.message)
  }
  return { id, name, ownerId, type: file.type }
}

// The file of a sound, only if it belongs to this room.
export async function soundFile(roomId: string, soundId: string) {
  if (!(await soundInRoom(roomId, soundId))) return undefined
  return check(await supabase.storage.from(BUCKET).download(`${roomId}/${soundId}`))
}

// Deleting a room deletes its rows by cascade, but not its files: those go here.
export async function removeRoomSounds(roomId: string) {
  const files = checkList(await supabase.storage.from(BUCKET).list(roomId, { limit: 1000 }))
  if (files.length) check(await supabase.storage.from(BUCKET).remove(files.map(file => `${roomId}/${file.name}`)))
}
