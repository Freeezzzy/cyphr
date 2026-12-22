import { createMiddleware } from 'hono/factory'
import { currentUser } from './auth.js'
import { isMember, type Member } from './storage/rooms.js'

// Middleware runs before the route. It either stops the request with an error,
// or lets it through with next(). What it found out is stored on the context (c.set).
export type Env = { Variables: { user: Member } }

// Authentication: who are you? Without a login, no room route runs.
export const requireLogin = createMiddleware<Env>(async (c, next) => {
  const user = await currentUser(c)
  if (!user) return c.json({ error: 'Not logged in' }, 401)
  c.set('user', user)
  await next()
})

// Authorization: may you open this room? Only its members may.
// 404 instead of 403: someone who is not a member does not even learn that the room exists.
export const requireRoomMember = createMiddleware<Env>(async (c, next) => {
  if (!(await isMember(c.req.param('id')!, c.get('user').id))) return c.json({ error: 'Room not found' }, 404)
  await next()
})
