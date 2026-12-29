import { randomBytes } from 'node:crypto'
import { check, supabase } from './client.js'
import { getRoom } from './rooms.js'

// 16 random bytes as 22 characters that are safe in an address. Nobody can guess that.
const newToken = () => randomBytes(16).toString('base64url')
export const INVITE_PATH = /^\/invite\/[\w-]{22}$/

// The token of the room's one invite link. It is made when someone first asks for it.
export async function getInviteToken(roomId: string): Promise<string> {
  // Only where there is none yet: if two ask at the same moment, both get the same one.
  check(await supabase.from('rooms').update({ invite_token: newToken() }).eq('id', roomId).is('invite_token', null))
  return check(await supabase.from('rooms').select('invite_token').eq('id', roomId).single())!.invite_token
}

// The old link stops working right away. Whoever already joined stays.
export async function renewInviteToken(roomId: string) {
  const token = newToken()
  check(await supabase.from('rooms').update({ invite_token: token }).eq('id', roomId))
  return token
}

export async function findInvitedRoom(token: string) {
  const row = check(await supabase.from('rooms').select('id').eq('invite_token', token).maybeSingle())
  return row ? getRoom(row.id) : undefined
}
