export type User = { id: string, name: string, avatarUrl?: string }

// Who is logged in. The login itself lives in httpOnly cookies that only the backend can read,
// so the frontend asks the backend; credentials: 'include' sends the cookies along.
export function useAuth() {
  const { apiBase } = useRuntimeConfig().public
  const api = $fetch.create({ baseURL: apiBase, credentials: 'include' })
  const user = useState<User | null>('user', () => null)

  async function load() {
    try {
      user.value = await api<User>('/auth/me')
    }
    catch (error) {
      if ((error as { statusCode?: number }).statusCode !== 401) throw error
      user.value = null
    }
  }

  // A real page change, not fetch: the browser has to go to Google and come back.
  // next: the invitation to come back to afterwards.
  function login(next?: string) {
    window.location.href = `${apiBase}/auth/login${next ? `?next=${encodeURIComponent(next)}` : ''}`
  }

  async function logout() {
    await api('/auth/logout', { method: 'POST' })
    user.value = null
  }

  return { user: readonly(user), load, login, logout }
}
