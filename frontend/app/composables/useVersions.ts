import type { Version, VersionContent } from '~/types/room'

// The saved versions of the room. They are not part of the live state: the list is loaded when the
// dialog opens. Restoring changes the room for everyone; the new state arrives over the live connection.
export function useVersions() {
  const { room } = useRoom()
  const { user } = useAuth()
  const versions = useState<Version[] | null>('versions', () => null)
  const api = $fetch.create({ baseURL: `${useRuntimeConfig().public.apiBase}/api`, credentials: 'include' })
  const path = (rest = '') => `/rooms/${room.value!.id}/versions${rest}`

  return {
    versions: readonly(versions),
    load: async () => {
      versions.value = null
      versions.value = await api<Version[]>(path())
    },
    save: async (name: string) => (versions.value = await api<Version[]>(path(), { method: 'POST', body: { name } })),
    content: (id: string) => api<VersionContent>(path(`/${id}`)),
    restore: async (id: string) => (versions.value = await api<Version[]>(path(`/${id}/restore`), { method: 'POST' })),
    remove: async (id: string) => {
      await api(path(`/${id}`), { method: 'DELETE' })
      versions.value = versions.value?.filter(version => version.id !== id) ?? null
    },
    // Whoever saved it, or whoever created the room (the first color). The server checks the same.
    mayRemove: (version: Version) => version.userId === user.value?.id || room.value?.members.find(member => member.id === user.value?.id)?.colorIndex === 0,
    nameOf: (userId?: string) => room.value?.members.find(member => member.id === userId)?.name ?? 'Jemand',
  }
}
