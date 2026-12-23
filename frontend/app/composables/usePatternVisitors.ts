// Who else is in which pattern right now (each person once, even with several windows open),
// and the color of a pattern (its creator's). Shared by the pattern picker and the pattern list.
// What a pattern carries when it is dragged from the pattern list into the playlist.
export const PATTERN_DRAG = 'application/x-cyphr-pattern'

export function usePatternVisitors() {
  const { room } = useRoom()
  const { peers } = usePresence()
  const { user } = useAuth()

  const visitors = computed(() => {
    const byPattern: Record<string, Map<string, { name: string; colorIndex: number }>> = {}
    for (const peer of Object.values(peers.value)) {
      if (peer.patternId && peer.userId !== user.value?.id) (byPattern[peer.patternId] ??= new Map()).set(peer.userId, peer)
    }
    return byPattern
  })
  const colorOf = (userId?: string) => personColor(room.value?.members.find(member => member.id === userId)?.colorIndex ?? -1)

  return { visitors, colorOf }
}
