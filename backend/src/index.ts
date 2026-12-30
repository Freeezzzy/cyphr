import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { createNodeWebSocket } from '@hono/node-ws'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { auth, FRONTEND_URL } from './auth.js'
import { invites } from './invites.js'
import { liveConnection } from './live.js'
import { requireLogin } from './middleware.js'
import { rooms } from './rooms.js'
import { samples } from './samples.js'
import { TEMPLATES } from './templates.js'

const PORT = Number(process.env.PORT ?? 3001)

// The built frontend (npm run build). With npm run dev, Nuxt delivers the pages itself.
const PAGES = fileURLToPath(new URL('../../frontend/.output/public', import.meta.url))

const app = new Hono()
const { injectWebSocket, upgradeWebSocket } = createNodeWebSocket({ app })

// Locally the frontend runs on another port, so the browser needs permission to call this API.
// credentials: the browser may send the login cookies along.
app.use('*', cors({ origin: FRONTEND_URL, credentials: true }))

// Everything except the login lies under /api: /rooms/:id is already a page of the frontend.
app.get('/api', c => c.json({ status: 'ok' }))
app.route('/auth', auth)

// The drum styles a new room can start from. Nothing secret, so no login needed.
app.get('/api/templates', c => c.json(TEMPLATES))

// One place, before all room routes: without a login, nothing gets through.
app.use('/api/rooms/*', requireLogin)
app.route('/api/rooms', rooms)
app.use('/api/invites/*', requireLogin)
app.route('/api/invites', invites)
app.use('/api/samples/*', requireLogin)
app.route('/api/samples', samples)

// Live connection to one room. It lies under /api/rooms/:id/, so requireLogin and
// requireRoomMember check the handshake like any other request. Without them, no connection.
app.get('/api/rooms/:id/live', upgradeWebSocket(liveConnection))
app.all('/api/*', c => c.json({ error: 'Not found' }, 404))

// Any other address is a file of the frontend. If there is no such file, it is a page like
// /rooms/abc: index.html loads the app, and its router shows the right page.
if (existsSync(PAGES)) {
  app.use(serveStatic({ root: PAGES }))
  app.get('*', serveStatic({ root: PAGES, path: 'index.html' }))
}

const server = serve({ fetch: app.fetch, port: PORT }, info => {
  console.log(`Backend running on http://localhost:${info.port}`)
})
injectWebSocket(server)
