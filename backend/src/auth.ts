import { createClient, type Session, type User } from '@supabase/supabase-js'
import type { Context } from 'hono'
import { Hono } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { INVITE_PATH } from './storage/invites.js'
import { saveProfile } from './storage/rooms.js'

// Online both are the same address, because this server also delivers the frontend (see index.ts).
const BACKEND_URL = process.env.BACKEND_URL ?? 'http://localhost:3001'
export const FRONTEND_URL = process.env.FRONTEND_URL ?? 'http://localhost:3000'

// Supabase only does the OAuth part (talking to Google). Which cookies the browser
// gets, and what is in them, is decided here.
// The cookies are httpOnly: JavaScript in the browser cannot read them, only send them along.
// secure: online the browser only sends them over https. Locally there is no https.
const COOKIE = { httpOnly: true, secure: BACKEND_URL.startsWith('https://'), sameSite: 'Lax', path: '/' } as const
const THIRTY_DAYS = 60 * 60 * 24 * 30

// supabase-js wants a storage for the login flow. On the server every request gets a
// fresh one in memory; what has to survive between requests goes into a cookie instead.
const VERIFIER_KEY = 'auth-code-verifier'
function supabaseAuth(verifier?: string) {
  const store = new Map<string, string>(verifier ? [[VERIFIER_KEY, verifier]] : [])
  const storage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  }
  const client = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { flowType: 'pkce', storage, storageKey: 'auth', autoRefreshToken: false, detectSessionInUrl: false },
  })
  return { auth: client.auth, store }
}

function setSessionCookies(c: Context, session: Session) {
  setCookie(c, 'access_token', session.access_token, { ...COOKIE, maxAge: session.expires_in })
  setCookie(c, 'refresh_token', session.refresh_token, { ...COOKIE, maxAge: THIRTY_DAYS })
}

// Only what the frontend needs to show who is logged in.
function toUser(user: User) {
  const { full_name, avatar_url } = user.user_metadata
  return { id: user.id, name: full_name ?? user.email, avatarUrl: avatar_url }
}

// Who sent this request? Read from the cookies; undefined if nobody is logged in.
// The access token expires after an hour; then the refresh token gets a new one.
export async function currentUser(c: Context) {
  const accessToken = getCookie(c, 'access_token')
  if (accessToken) {
    const { data } = await supabaseAuth().auth.getUser(accessToken)
    if (data.user) return toUser(data.user)
  }
  const refreshToken = getCookie(c, 'refresh_token')
  if (refreshToken) {
    const { data } = await supabaseAuth().auth.refreshSession({ refresh_token: refreshToken })
    if (data.session?.user) {
      setSessionCookies(c, data.session)
      return toUser(data.session.user)
    }
  }
  return undefined
}

export const auth = new Hono()

// Step 1: send the browser to Google (via Supabase).
// next: the invitation to come back to. Nothing else is accepted, or a link with a foreign address in it
// could send people from our login to a fake page.
auth.get('/login', async (c) => {
  const { auth, store } = supabaseAuth()
  const { data, error } = await auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${BACKEND_URL}/auth/callback`, skipBrowserRedirect: true },
  })
  if (error) throw error
  // PKCE: only whoever started the login can finish it. The secret half stays in this cookie.
  setCookie(c, 'code_verifier', store.get(VERIFIER_KEY)!, { ...COOKIE, path: '/auth', maxAge: 60 * 10 })
  const next = c.req.query('next') ?? ''
  if (INVITE_PATH.test(next)) setCookie(c, 'next', next, { ...COOKIE, path: '/auth', maxAge: 60 * 10 })
  else deleteCookie(c, 'next', { path: '/auth' })
  return c.redirect(data.url)
})

// Step 2: Google sends the browser back with a one-time code; trade it for a session.
auth.get('/callback', async (c) => {
  const code = c.req.query('code')
  const verifier = getCookie(c, 'code_verifier')
  const next = getCookie(c, 'next') ?? ''
  deleteCookie(c, 'code_verifier', { path: '/auth' })
  deleteCookie(c, 'next', { path: '/auth' })
  if (!code || !verifier) return c.text('Login failed: code or verifier missing', 400)
  const { data, error } = await supabaseAuth(verifier).auth.exchangeCodeForSession(code)
  if (error) return c.text(`Login failed: ${error.message}`, 400)
  setSessionCookies(c, data.session)
  // Remember the user, so others can add them to a board by email.
  await saveProfile({ ...toUser(data.user), email: data.user.email!.toLowerCase() })
  return c.redirect(INVITE_PATH.test(next) ? FRONTEND_URL + next : FRONTEND_URL)
})

auth.get('/me', async (c) => {
  const user = await currentUser(c)
  if (!user) return c.json({ error: 'Not logged in' }, 401)
  return c.json(user)
})

// Deleting the cookies logs this browser out; signOut also invalidates the refresh token at Supabase.
auth.post('/logout', async (c) => {
  const accessToken = getCookie(c, 'access_token')
  if (accessToken) await supabaseAuth().auth.admin.signOut(accessToken)
  deleteCookie(c, 'access_token', { path: '/' })
  deleteCookie(c, 'refresh_token', { path: '/' })
  return c.body(null, 204)
})
