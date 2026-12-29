import { check, checkList, DUPLICATE_KEY, supabase } from './client.js'

export type Member = { id: string; name: string; avatarUrl?: string }
// colorIndex: the person's color in this room, handed out once on joining.
export type RoomMember = Member & { colorIndex: number }
export type Room = { id: string; name: string; bpm: number; createdAt: string; members: RoomMember[] }
// As many as there are person colors: beyond that nobody could tell who owns what.
export const MAX_MEMBERS = 4
export type Profile = Member & { email: string }

type ProfileRow = { id: string; name: string; avatar_url: string | null }
type RoomRow = {
  id: string
  name: string
  bpm: number
  created_at: string
  room_members: { color_index: number; profiles: ProfileRow }[]
}

// The members come along through room_members, the table between rooms and profiles.
const ROOM_WITH_MEMBERS = 'id, name, bpm, created_at, room_members(color_index, profiles(id, name, avatar_url))'

function toMember(row: ProfileRow): Member {
  return { id: row.id, name: row.name, avatarUrl: row.avatar_url ?? undefined }
}

function toRoom(row: RoomRow): Room {
  const members = row.room_members
    .map(member => ({ ...toMember(member.profiles), colorIndex: member.color_index }))
    .sort((a, b) => a.colorIndex - b.colorIndex)
  return { id: row.id, name: row.name, bpm: row.bpm, createdAt: row.created_at, members }
}

// Every login updates the profile, so name and picture stay current.
export async function saveProfile(profile: Profile) {
  check(await supabase.from('profiles').upsert({ id: profile.id, email: profile.email, name: profile.name, avatar_url: profile.avatarUrl }))
}

export async function findProfileByEmail(email: string) {
  const row = check(await supabase.from('profiles').select('id, name, avatar_url').eq('email', email).maybeSingle())
  return row ? toMember(row) : undefined
}

// Only the rooms this user is a member of, newest first.
export async function listRooms(userId: string) {
  const memberships = checkList(await supabase.from('room_members').select('room_id').eq('user_id', userId))
  const rows = checkList(await supabase
    .from('rooms')
    .select(ROOM_WITH_MEMBERS)
    .in('id', memberships.map(membership => membership.room_id))
    .order('created_at', { ascending: false }))
  return (rows as unknown as RoomRow[]).map(toRoom)
}

export async function getRoom(id: string) {
  const row = check(await supabase.from('rooms').select(ROOM_WITH_MEMBERS).eq('id', id).maybeSingle())
  return row ? toRoom(row as unknown as RoomRow) : undefined
}

// Returns false if a room with this id already exists. Whoever creates it is its first member.
export async function insertRoom(room: { id: string; name: string; bpm: number }, userId: string) {
  const { error } = await supabase.from('rooms').insert(room)
  if (error?.code === DUPLICATE_KEY) return false
  if (error) throw new Error(error.message)
  await addMember(room.id, userId)
  return true
}

// The new member gets the lowest free color; without one left, the room is full.
// If two join at the same moment and pick the same color, the database refuses one; it simply tries again.
export async function addMember(roomId: string, userId: string): Promise<'added' | 'member' | 'full'> {
  if (await isMember(roomId, userId)) return 'member'
  const taken = checkList(await supabase.from('room_members').select('color_index').eq('room_id', roomId))
  const used = new Set(taken.map(row => row.color_index))
  let colorIndex = 0
  while (used.has(colorIndex)) colorIndex++
  if (colorIndex >= MAX_MEMBERS) return 'full'
  const { error } = await supabase.from('room_members').insert({ room_id: roomId, user_id: userId, color_index: colorIndex })
  if (error?.code === DUPLICATE_KEY) return addMember(roomId, userId)
  if (error) throw new Error(error.message)
  return 'added'
}

export async function renameRoom(id: string, name: string) {
  const rows = checkList(await supabase.from('rooms').update({ name }).eq('id', id).select('id'))
  return rows.length > 0
}

export async function saveBpm(id: string, bpm: number) {
  check(await supabase.from('rooms').update({ bpm }).eq('id', id))
}

// The database deletes tracks, notes and memberships as well (on delete cascade).
export async function deleteRoom(id: string) {
  const rows = checkList(await supabase.from('rooms').delete().eq('id', id).select('id'))
  return rows.length > 0
}

// Whoever created the room was its first member and so has the first color. Nobody can leave a room.
export async function isCreator(roomId: string, userId: string) {
  const row = check(await supabase.from('room_members').select('room_id').eq('room_id', roomId).eq('user_id', userId).eq('color_index', 0).maybeSingle())
  return row !== null
}

export async function isMember(roomId: string, userId: string) {
  const row = check(await supabase.from('room_members').select('room_id').eq('room_id', roomId).eq('user_id', userId).maybeSingle())
  return row !== null
}
