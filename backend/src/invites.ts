import { Hono } from 'hono'
import { announceMember } from './live/state.js'
import type { Env } from './middleware.js'
import { findInvitedRoom } from './storage/invites.js'
import { addMember, getRoom, MAX_MEMBERS } from './storage/rooms.js'

// What someone can do with an invite link, without being a member yet. The token in the link is the
// permission; who is logged in is already checked in index.ts (requireLogin).
export const invites = new Hono<Env>()

// Looking at an invitation changes nothing: only what is needed to decide about joining.
invites.get('/:token', async (c) => {
  const room = await findInvitedRoom(c.req.param('token'))
  if (!room) return c.json({ error: 'Invitation not found' }, 404)
  const joined = room.members.some(member => member.id === c.get('user').id)
  return c.json({ roomId: room.id, name: room.name, members: room.members, joined, full: room.members.length >= MAX_MEMBERS })
})

// Joining. Whoever is a member already simply gets the room.
invites.post('/:token', async (c) => {
  const room = await findInvitedRoom(c.req.param('token'))
  if (!room) return c.json({ error: 'Invitation not found' }, 404)
  const result = await addMember(room.id, c.get('user').id)
  if (result === 'full') return c.json({ error: 'Room is full' }, 403)
  if (result === 'added') announceMember(room.id, (await getRoom(room.id))!.members.find(m => m.id === c.get('user').id)!)
  return c.json({ roomId: room.id })
})
