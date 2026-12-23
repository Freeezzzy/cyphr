import type { LiveMessage, RoomCommand } from '~/types/live'

export type LiveStatus = 'connecting' | 'open' | 'closed'

// If the connection drops, try again after this long. On reconnecting the server sends
// the full state again (snapshot), so nothing is lost but what happened in between is caught up.
const RETRY_DELAY = 2000

// The open connection to the current room. Only this file knows the WebSocket.
let socket: WebSocket | null = null
let retry: ReturnType<typeof setTimeout> | undefined

export function useLive() {
  // Same server, other protocol: http becomes ws, https becomes wss.
  // Online apiBase is empty, then it is the address of this page.
  const liveBase = (useRuntimeConfig().public.apiBase || window.location.origin).replace(/^http/, 'ws')
  const status = useState<LiveStatus>('liveStatus', () => 'closed')

  // The handshake is a normal HTTP request, so the browser sends the login cookies along
  // and the backend checks login and membership before the connection opens.
  function connect(roomId: string, onMessage: (message: LiveMessage) => void) {
    disconnect()
    status.value = 'connecting'
    const opening = new WebSocket(`${liveBase}/api/rooms/${roomId}/live`)
    opening.onopen = () => (status.value = 'open')
    opening.onmessage = event => onMessage(JSON.parse(event.data))
    // Only reconnect if this is still the connection we want, not one we closed on purpose.
    opening.onclose = () => {
      if (socket !== opening) return
      status.value = 'closed'
      retry = setTimeout(() => connect(roomId, onMessage), RETRY_DELAY)
    }
    socket = opening
  }

  function disconnect() {
    clearTimeout(retry)
    const closing = socket
    socket = null
    closing?.close()
    status.value = 'closed'
  }

  // Unlike a request, there is no answer: the command is sent and that is it.
  function send(command: RoomCommand) {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(command))
  }

  return { status: readonly(status), connect, disconnect, send }
}
