import type { Room } from '~/types/room'

// Which room the invite dialog is open for (see InviteDialog); null = closed.
export function useInvite() {
  const target = useState<Pick<Room, 'id' | 'name'> | null>('inviteTarget', () => null)
  return { target, invite: ({ id, name }: Pick<Room, 'id' | 'name'>) => (target.value = { id, name }) }
}
