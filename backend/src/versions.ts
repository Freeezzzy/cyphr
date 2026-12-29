import { Hono } from 'hono'
import { restoreRoomVersion, saveRoomVersion } from './live/versions.js'
import type { Env } from './middleware.js'
import { isCreator } from './storage/rooms.js'
import { deleteVersion, getVersion, getVersionContent, listVersions } from './storage/versions.js'

// The versions of a room. Mounted under /rooms/:id/versions, so only members get here.
// Every member saves, listens to and restores them; each restoring makes a backup first.
export const versions = new Hono<Env>()

const MAX_NAME = 60

versions.get('/', async c => c.json(await listVersions(c.req.param('id')!)))

versions.post('/', async (c) => {
  const { name } = await c.req.json()
  const clean = typeof name === 'string' ? name.trim().slice(0, MAX_NAME) : ''
  if (!clean) return c.json({ error: 'Version needs a name' }, 400)
  if (!(await saveRoomVersion(c.req.param('id')!, c.get('user'), clean))) return c.json({ error: 'Too many versions' }, 409)
  return c.json(await listVersions(c.req.param('id')!), 201)
})

versions.get('/:versionId', async (c) => {
  const content = await getVersionContent(c.req.param('id')!, c.req.param('versionId'))
  return content ? c.json(content) : c.json({ error: 'Version not found' }, 404)
})

versions.post('/:versionId/restore', async (c) => {
  const roomId = c.req.param('id')!
  const version = await getVersion(roomId, c.req.param('versionId'))
  if (!version) return c.json({ error: 'Version not found' }, 404)
  if (!(await restoreRoomVersion(roomId, c.get('user'), version))) return c.json({ error: 'Someone else is restoring' }, 409)
  return c.json(await listVersions(roomId))
})

// Whoever saved it, or whoever created the room.
versions.delete('/:versionId', async (c) => {
  const roomId = c.req.param('id')!
  const version = await getVersion(roomId, c.req.param('versionId'))
  if (!version) return c.json({ error: 'Version not found' }, 404)
  if (version.userId !== c.get('user').id && !(await isCreator(roomId, c.get('user').id))) return c.json({ error: 'Not your version' }, 403)
  await deleteVersion(roomId, version.id)
  return c.body(null, 204)
})
