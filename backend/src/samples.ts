import { Hono } from 'hono'
import { PRESETS } from './presets.js'
import { sampleFile } from './storage/samples.js'

// The recorded sounds that come with the app: those of the presets, and the rest of the rock drum kit.
// The files are not in the repository, because their license does not allow passing them on.
// The names shown for them are in the frontend (utils/sampleSounds.ts).
const REST_OF_KIT = ['rock-sidestick', 'rock-halfopen', 'rock-tom1', 'rock-tom2', 'rock-tom3', 'rock-tom4', 'rock-ride', 'rock-splash']
export const SAMPLE_SOUNDS = new Set([...PRESETS.flatMap(preset => preset.tracks.map(track => track.sound)), ...REST_OF_KIT])

// Mounted under /api/samples, only for people who are logged in.
export const samples = new Hono()

// The browser may keep a file: a changed sound gets a new name.
samples.get('/:id', async (c) => {
  const id = c.req.param('id')
  if (!SAMPLE_SOUNDS.has(id)) return c.json({ error: 'Sound not found' }, 404)
  const file = await sampleFile(id)
  return c.body(await file.arrayBuffer(), 200, { 'Content-Type': file.type, 'Cache-Control': 'private, max-age=31536000, immutable' })
})
