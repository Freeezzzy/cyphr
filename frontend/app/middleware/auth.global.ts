// Runs before every page change. Whoever is not logged in goes back to the overview,
// which shows the login button. An invitation shows it itself, so the login leads back there.
// This is only for convenience: it saves a page that would fail anyway. The protection
// itself is in the backend, because a request from Bruno never passes through here.
export default defineNuxtRouteMiddleware(async (to) => {
  if (to.path === '/' || to.path.startsWith('/invite/')) return
  const { user, load } = useAuth()
  if (!user.value) await load()
  if (!user.value) return navigateTo('/')
})
