import { check, checkList, supabase } from './client.js'

// What a comment hangs on. A message without a target belongs to the chat.
export type Target = { kind: 'track' | 'pattern' | 'clip'; id: string }
// parentId: the comment this one answers. resolvedBy: who marked the comment as done; missing = open.
export type Message = { id: string; userId: string; text: string; target?: Target; parentId?: string; resolvedBy?: string; edited: boolean; createdAt: string }

type MessageRow = {
  id: string
  user_id: string
  text: string
  track_id: string | null
  pattern_id: string | null
  clip_id: string | null
  parent_id: string | null
  resolved_by: string | null
  edited: boolean
  created_at: string
}
const COLUMNS = 'id, user_id, text, track_id, pattern_id, clip_id, parent_id, resolved_by, edited, created_at'
// A room opens with the latest messages of the chat; older ones stay in the database.
const CHAT_LENGTH = 200

function toTarget(row: MessageRow): Target | undefined {
  if (row.track_id) return { kind: 'track', id: row.track_id }
  if (row.pattern_id) return { kind: 'pattern', id: row.pattern_id }
  return row.clip_id ? { kind: 'clip', id: row.clip_id } : undefined
}

function toMessage(row: MessageRow): Message {
  return { id: row.id, userId: row.user_id, text: row.text, target: toTarget(row), parentId: row.parent_id ?? undefined, resolvedBy: row.resolved_by ?? undefined, edited: row.edited, createdAt: row.created_at }
}

// The latest chat messages and all comments of a room.
export async function listMessages(roomId: string) {
  const ofRoom = () => supabase.from('messages').select(COLUMNS).eq('room_id', roomId).order('created_at', { ascending: false })
  const [chat, comments] = await Promise.all([
    ofRoom().is('track_id', null).is('pattern_id', null).is('clip_id', null).limit(CHAT_LENGTH),
    ofRoom().or('track_id.not.is.null,pattern_id.not.is.null,clip_id.not.is.null'),
  ])
  return [...checkList(chat), ...checkList(comments)].map(toMessage)
}

export async function getMessage(roomId: string, id: string) {
  const row = check(await supabase.from('messages').select(COLUMNS).eq('id', id).eq('room_id', roomId).maybeSingle())
  return row ? toMessage(row) : undefined
}

// The database adds the time.
export async function insertMessage(roomId: string, message: { userId: string; text: string; target?: Target; parentId?: string }) {
  const { userId, text, target, parentId } = message
  const row = { id: crypto.randomUUID(), room_id: roomId, user_id: userId, text, parent_id: parentId ?? null, ...(target && { [`${target.kind}_id`]: target.id }) }
  return toMessage(check(await supabase.from('messages').insert(row).select(COLUMNS).single()) as MessageRow)
}

// Only the author edits: for anyone else no row matches, and nothing happens.
export async function editMessage(roomId: string, id: string, userId: string, text: string) {
  const row = check(await supabase.from('messages').update({ text, edited: true }).eq('id', id).eq('room_id', roomId).eq('user_id', userId).select(COLUMNS).maybeSingle())
  return row ? toMessage(row) : undefined
}

export async function resolveMessage(roomId: string, id: string, resolvedBy: string | null) {
  const row = check(await supabase.from('messages').update({ resolved_by: resolvedBy }).eq('id', id).eq('room_id', roomId).select(COLUMNS).maybeSingle())
  return row ? toMessage(row) : undefined
}

// Only the author deletes, and only while nobody has answered: the answers would go with it.
export async function deleteMessage(roomId: string, id: string, userId: string) {
  const answers = checkList(await supabase.from('messages').select('id').eq('parent_id', id).limit(1))
  if (answers.length) return false
  const rows = checkList(await supabase.from('messages').delete().eq('id', id).eq('room_id', roomId).eq('user_id', userId).select('id'))
  return rows.length > 0
}
