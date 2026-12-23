import type { Hover, LiveMessage, Peer } from '~/types/live'

type PresenceMessage = Extract<LiveMessage, { type: 'hover' | 'view' | 'join' | 'leave' }>

// Everyone else who has the room open right now, by connection: which pattern they look at and where they point.
// Nothing here is stored; it only exists while someone is there.
export function usePresence() {
  const peers = useState<Record<string, Peer>>('peers', () => ({}))
  const { send } = useLive()

  // The last hover sent, so moving within the same step sends nothing.
  let lastHover = ''
  function sendHover(hover: Hover) {
    const key = JSON.stringify(hover)
    if (key === lastHover) return
    lastHover = key
    send({ type: 'hover', hover })
  }

  function reset(list: Peer[]) {
    peers.value = Object.fromEntries(list.map(peer => [peer.connectionId, peer]))
    lastHover = ''
  }

  function receive(message: PresenceMessage) {
    if (message.type === 'join') {
      const { type: _type, ...peer } = message
      peers.value = { ...peers.value, [peer.connectionId]: peer }
    }
    if (message.type === 'hover') {
      const peer = peers.value[message.connectionId]
      if (peer) peers.value = { ...peers.value, [peer.connectionId]: { ...peer, hover: message.hover } }
    }
    // Someone switched to another pattern: they no longer point at anything here.
    if (message.type === 'view') {
      const peer = peers.value[message.connectionId]
      if (peer) peers.value = { ...peers.value, [peer.connectionId]: { ...peer, patternId: message.patternId, hover: null } }
    }
    if (message.type === 'leave') {
      const { [message.connectionId]: _left, ...rest } = peers.value
      peers.value = rest
    }
  }

  return { peers: readonly(peers), sendHover, reset, receive }
}
