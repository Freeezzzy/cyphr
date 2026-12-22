import { serve } from '@hono/node-server'
import { createNodeWebSocket } from '@hono/node-ws'
import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { auth, FRONTEND_URL } from './auth.js'
import { liveConnection } from './live.js'
import { requireLogin } from './middleware.js'
import { rooms } from './rooms.js'
import { TEMPLATES } from './templates.js'

const PORT = 3001

const app = new Hono()
const { injectWebSocket, upgradeWebSocket } = createNodeWebSocket({ app })

// The frontend runs on another port, so the browser needs permission to call this API.
// credentials: the browser may send the login cookies along.
app.use('*', cors({ origin: FRONTEND_URL, credentials: true }))

app.get('/', c => c.json({ status: 'ok' }))
app.route('/auth', auth)

// The drum styles a new room can start from. Nothing secret, so no login needed.
app.get('/templates', c => c.json(TEMPLATES))

// One place, before all room routes: without a login, nothing gets through.
app.use('/rooms/*', requireLogin)
app.route('/rooms', rooms)

// Live connection to one room. It lies under /rooms/:id/, so requireLogin and
// requireRoomMember check the handshake like any other request. Without them, no connection.
app.get('/rooms/:id/live', upgradeWebSocket(liveConnection))

const server = serve({ fetch: app.fetch, port: PORT }, info => {
  console.log(`Backend running on http://localhost:${info.port}`)
})
injectWebSocket(server)
