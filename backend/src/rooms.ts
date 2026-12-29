import { Hono } from 'hono'
import { announceMember, liveMembers } from './live/state.js'
import { type Env, requireRoomMember } from './middleware.js'
import { getInviteToken, renewInviteToken } from './storage/invites.js'
import { insertTemplate } from './storage/music.js'
import { removeRoomSounds } from './storage/sounds.js'
import { addMember, deleteRoom, findProfileByEmail, getRoom, insertRoom, isCreator, listRooms, MAX_MEMBERS, renameRoom } from './storage/rooms.js'
import { sounds } from './sounds.js'
import { findTemplate } from './templates.js'
import { versions } from './versions.js'

// REST routes for the rooms. Tracks and notes are loaded and changed over the live connection (see live.ts).
// Who is logged in is already checked in index.ts (requireLogin).
export const rooms = new Hono<Env>()

// Every route with a room id is only for members of that room.
rooms.use('/:id/*', requireRoomMember)
rooms.route('/:id/sounds', sounds)
rooms.route('/:id/versions', versions)

// With everyone who has the room open right now; that is only known here, not in the database.
rooms.get('/', async (c) => {
  const list = await listRooms(c.get('user').id)
  return c.json(list.map(room => ({ ...room, live: liveMembers(room.id) })))
})

// A new room starts from a drum style (see templates.ts): its tracks, pattern and tempo.
rooms.post('/', async (c) => {
  const { id, name, templateId } = await c.req.json()
  if (typeof id !== 'string' || typeof name !== 'string' || !name.trim()) return c.json({ error: 'Room needs an id and a name' }, 400)
  const template = findTemplate(templateId)
  if (!template) return c.json({ error: 'Unknown drum style' }, 400)
  if (!(await insertRoom({ id, name: name.trim(), bpm: template.bpm }, c.get('user').id))) {
    return c.json({ error: 'A room with this id already exists' }, 409)
  }
  await insertTemplate(id, template, c.get('user').id)
  return c.json(await getRoom(id), 201)
})

// Adds someone to a room by email. They must have logged in once, so we know them.
rooms.post('/:id/members', async (c) => {
  const roomId = c.req.param('id')
  const { email } = await c.req.json()
  if (typeof email !== 'string') return c.json({ error: 'Member needs an email' }, 400)
  const profile = await findProfileByEmail(email.trim().toLowerCase())
  if (!profile) return c.json({ error: 'Nobody with this email has logged in yet' }, 404)
  const result = await addMember(roomId, profile.id)
  if (result === 'member') return c.json({ error: 'Already a member' }, 409)
  if (result === 'full') return c.json({ error: 'Room is full' }, 403)
  const member = (await getRoom(roomId))!.members.find(m => m.id === profile.id)!
  announceMember(roomId, member)
  return c.json(member, 201)
})

// The room's invite link: any member may see it (GET) or replace it with a new one (POST).
rooms.get('/:id/invite', async (c) => {
  const id = c.req.param('id')
  const [token, room] = await Promise.all([getInviteToken(id), getRoom(id)])
  return c.json({ token, full: room!.members.length >= MAX_MEMBERS })
})
rooms.post('/:id/invite', async c => c.json({ token: await renewInviteToken(c.req.param('id')) }))

rooms.get('/:id', async (c) => {
  const room = await getRoom(c.req.param('id'))
  if (!room) return c.json({ error: 'Room not found' }, 404)
  return c.json(room)
})

rooms.patch('/:id', async (c) => {
  const { name } = await c.req.json()
  if (typeof name !== 'string' || !name.trim()) return c.json({ error: 'Room needs a name' }, 400)
  if (!(await renameRoom(c.req.param('id'), name.trim()))) return c.json({ error: 'Room not found' }, 404)
  return c.json(await getRoom(c.req.param('id')))
})

// Only whoever created the room may delete it, with everything in it.
rooms.delete('/:id', async (c) => {
  if (!(await isCreator(c.req.param('id'), c.get('user').id))) return c.json({ error: 'Only the creator may delete the room' }, 403)
  await removeRoomSounds(c.req.param('id'))
  if (!(await deleteRoom(c.req.param('id')))) return c.json({ error: 'Room not found' }, 404)
  return c.body(null, 204)
})
