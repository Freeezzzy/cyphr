import type { Invitation, Room, RoomMember, Template } from '~/types/room'

// The list of rooms for the overview. Every change goes through one of the functions below.
// credentials: the backend needs the login cookies to know whose rooms to list.
export function useRooms() {
  const api = $fetch.create({ baseURL: `${useRuntimeConfig().public.apiBase}/api`, credentials: 'include' })
  const rooms = useState<Room[]>('rooms', () => [])

  async function load() {
    rooms.value = await api<Room[]>('/rooms')
  }

  function loadTemplates() {
    return api<Template[]>('/templates')
  }

  // Returns undefined if the room does not exist, or this user is not a member.
  async function getRoom(id: string) {
    try {
      return await api<Room>(`/rooms/${id}`)
    }
    catch (error) {
      if ((error as { statusCode?: number }).statusCode === 404) return undefined
      throw error
    }
  }

  // Waits for the backend, because the new room is opened right away and has to exist there.
  async function addRoom(name: string, templateId: string) {
    const room = await api<Room>('/rooms', { method: 'POST', body: { id: crypto.randomUUID(), name, templateId } })
    rooms.value = [room, ...rooms.value]
    return room.id
  }

  function renameRoom(id: string, name: string) {
    rooms.value = rooms.value.map(room => (room.id === id ? { ...room, name } : room))
    api(`/rooms/${id}`, { method: 'PATCH', body: { name } })
  }

  function removeRoom(id: string) {
    rooms.value = rooms.value.filter(room => room.id !== id)
    api(`/rooms/${id}`, { method: 'DELETE' })
  }

  // Waits for the backend: only it knows whether someone with this email exists.
  async function addMember(roomId: string, email: string) {
    const member = await api<RoomMember>(`/rooms/${roomId}/members`, { method: 'POST', body: { email } })
    rooms.value = rooms.value.map(room => (room.id === roomId ? { ...room, members: [...room.members, member] } : room))
  }

  // The room's invite link; renew: a new one, which makes the old one invalid.
  function getInvite(roomId: string, renew = false) {
    return api<{ token: string; full?: boolean }>(`/rooms/${roomId}/invite`, { method: renew ? 'POST' : 'GET' })
  }

  // What an invite link leads to. Looking does not join yet.
  function getInvitation(token: string) {
    return api<Invitation>(`/invites/${encodeURIComponent(token)}`)
  }

  function join(token: string) {
    return api<{ roomId: string }>(`/invites/${encodeURIComponent(token)}`, { method: 'POST' })
  }

  return { rooms: readonly(rooms), load, loadTemplates, getRoom, addRoom, renameRoom, removeRoom, addMember, getInvite, getInvitation, join }
}
