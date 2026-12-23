import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { broadcast, liveRooms } from './live/state.js'
import type { Env } from './middleware.js'
import { saveSound, soundFile } from './storage/sounds.js'

// Uploading and fetching a room's own sounds. Mounted under /rooms/:id/sounds, so only members get here.
// The file goes through the backend: the bucket stays private and the membership check is the same as everywhere.
export const sounds = new Hono<Env>()

// The most a single file may have in this Supabase project (free plan).
const MAX_SIZE = 50 * 1024 * 1024
const MAX_NAME = 24
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

// The length (at most 3 min) is checked in the browser, which has to decode the file anyway.
sounds.post('/', bodyLimit({ maxSize: MAX_SIZE + 64 * 1024, onError: c => c.json({ error: 'File too large' }, 413) }), async (c) => {
  const roomId = c.req.param('id')!
  const body = await c.req.parseBody()
  const file = body.file
  if (!(file instanceof File)) return c.json({ error: 'No file' }, 400)
  if (file.size > MAX_SIZE) return c.json({ error: 'File too large' }, 413)
  if (!file.type.startsWith('audio/')) return c.json({ error: 'Not an audio file' }, 415)
  const given = typeof body.name === 'string' ? body.name : file.name.replace(/\.[^.]+$/, '')
  const name = given.trim().slice(0, MAX_NAME) || 'Sound'
  // The browser chooses the id (like for tracks), so it can keep the decoded sound under it right away.
  const id = typeof body.id === 'string' && UUID.test(body.id) ? body.id : crypto.randomUUID()
  const sound = await saveSound(roomId, id, c.get('user').id, name, file)
  // Everyone in the room learns about it right away and starts loading it in the background.
  const room = liveRooms.get(roomId)
  if (room) broadcast(room, null, { type: 'sound', sound })
  return c.json(sound, 201)
})

// A sound never changes (a new upload gets a new id), so the browser may keep it.
sounds.get('/:soundId', async (c) => {
  const file = await soundFile(c.req.param('id')!, c.req.param('soundId'))
  if (!file) return c.json({ error: 'Sound not found' }, 404)
  return c.body(await file.arrayBuffer(), 200, { 'Content-Type': file.type, 'Cache-Control': 'private, max-age=31536000, immutable' })
})
