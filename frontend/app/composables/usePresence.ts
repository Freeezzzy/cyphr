import type { LiveMessage, Peer, Viewport } from '~/types/live'

// Everyone else who has the board open right now, by connection: name, pointer, what they see and select.
// Nothing here is stored; it only exists while someone is there.
export function usePresence() {
  const peers = useState<Record<string, Peer>>('peers', () => ({}))
  const followingId = useState<string | null>('followingId', () => null)
  const { send } = useLive()

  // x and y in canvas coordinates, so the pointer lands on the same spot for everyone, whatever their zoom.
  function sendCursor(x: number, y: number) {
    send({ type: 'cursor', x, y })
  }

  function hideCursor() {
    send({ type: 'cursor-hide' })
  }

  function sendViewport(viewport: Viewport) {
    send({ type: 'viewport', ...viewport })
  }

  function sendSelection(id: string | null) {
    send({ type: 'select', id })
  }

  function updatePeer(connectionId: string, changes: Partial<Peer>) {
    const peer = peers.value[connectionId]
    if (peer) peers.value = { ...peers.value, [connectionId]: { ...peer, ...changes } }
  }

  function receive(message: Exclude<LiveMessage, { type: 'create' | 'update' | 'delete' }>) {
    if (message.type === 'presence') peers.value = Object.fromEntries(message.peers.map(peer => [peer.connectionId, peer]))
    if (message.type === 'join') {
      const { type: _type, ...peer } = message
      peers.value = { ...peers.value, [peer.connectionId]: peer }
    }
    if (message.type === 'cursor') updatePeer(message.connectionId, { cursor: { x: message.x, y: message.y } })
    if (message.type === 'cursor-hide') updatePeer(message.connectionId, { cursor: undefined })
    if (message.type === 'viewport') updatePeer(message.connectionId, { viewport: { x: message.x, y: message.y, scale: message.scale } })
    if (message.type === 'select') updatePeer(message.connectionId, { selectedId: message.id })
    if (message.type === 'leave') {
      const { [message.connectionId]: _left, ...rest } = peers.value
      peers.value = rest
      if (followingId.value === message.connectionId) followingId.value = null
    }
  }

  // Following someone: my view takes over theirs until I move myself.
  function follow(connectionId: string | null) {
    followingId.value = connectionId
  }

  function clear() {
    peers.value = {}
    followingId.value = null
  }

  return { peers: readonly(peers), followingId: readonly(followingId), sendCursor, hideCursor, sendViewport, sendSelection, receive, follow, clear }
}
