import { useLocalStorage } from '@vueuse/core'
import type { LiveMessage } from '~/types/live'
import type { Message, Target } from '~/types/room'

type MessageMessage = Extract<LiveMessage, { type: 'snapshot' | 'message' | 'message-removed' }>

export const MAX_TEXT = 1000

// The chat of the room and the comments on its tracks, patterns and clips. The server decides:
// commands go out, and everyone, me included, applies the message that comes back.
export function useMessages() {
  // In the order they were written.
  const all = useState<Message[]>('messages', () => [])
  const { room, tracks } = useRoom()
  const { peers } = usePresence()
  const { patterns } = usePatterns()
  const { clips } = usePlaylist()
  const { user } = useAuth()
  const { send } = useLive()
  // Up to when I have read each place (the chat, a track …) of each room. Kept in this browser.
  const read = useLocalStorage<Record<string, number>>('cyphr-read', {})

  const time = (message: Message) => Date.parse(message.createdAt)
  const placeKey = (target?: Target) => (target ? `${target.kind}:${target.id}` : 'chat')
  const readKey = (target?: Target) => `${room.value?.id}:${placeKey(target)}`

  // A deleted track, pattern or clip takes its comments along (the database does the same).
  const exists = ({ kind, id }: Target) => kind === 'clip' ? !!clips.value[id] : (kind === 'track' ? tracks : patterns).value.some(place => place.id === id)
  const messages = computed(() => all.value.filter(m => !m.target || exists(m.target)))

  const chat = computed(() => messages.value.filter(m => !m.target))
  // Each comment with its answers, in the order they were written.
  const threads = computed(() => messages.value
    .filter(m => m.target && !m.parentId)
    .map(root => ({ root, target: root.target!, answers: messages.value.filter(m => m.parentId === root.id) })))
  const unread = computed(() => messages.value.filter(m => m.userId !== user.value?.id && time(m) > (read.value[readKey(m.target)] ?? 0)))

  function receive(message: MessageMessage) {
    if (message.type === 'message-removed') return void (all.value = all.value.filter(m => m.id !== message.messageId))
    // A new message, or a known one that was edited or marked as done.
    const next = message.type === 'snapshot' ? message.messages : [...all.value.filter(m => m.id !== message.message.id), message.message]
    all.value = [...next].sort((a, b) => time(a) - time(b))
  }

  // Marks these messages as read, each in its place.
  function markRead(seen: Message[]) {
    const next = { ...read.value }
    for (const m of seen) next[readKey(m.target)] = Math.max(next[readKey(m.target)] ?? 0, time(m))
    read.value = next
  }

  // Someone who joined the room after I opened it is not among its members yet, but is present.
  const authorOf = (userId?: string) => room.value?.members.find(member => member.id === userId) ?? Object.values(peers.value).find(peer => peer.userId === userId)

  function ownerOf({ kind, id }: Target) {
    if (kind === 'track') return tracks.value.find(track => track.id === id)?.ownerId
    return kind === 'clip' ? clips.value[id]?.userId : patterns.value.find(pattern => pattern.id === id)?.creatorId
  }

  function nameOf({ kind, id }: Target) {
    if (kind === 'track') return `Spur ${tracks.value.find(track => track.id === id)?.name}`
    const clip = clips.value[id]
    const name = patterns.value.find(pattern => pattern.id === (clip?.patternId ?? id))?.name
    return clip ? `Clip ${name}, Takt ${clip.bar + 1}, Spur ${clip.lane + 1}` : `Pattern ${name}`
  }

  return {
    chat,
    threads,
    unread,
    receive,
    markRead,
    authorOf,
    nameOf,
    reset: () => (all.value = []),
    isMine: (message: Message) => message.userId === user.value?.id,
    // The author, or whoever owns what the comment hangs on (the server checks the same).
    mayResolve: (root: Message) => [root.userId, ownerOf(root.target!)].includes(user.value?.id),
    write: (text: string, target?: Target) => send({ type: 'message-add', text, target }),
    answer: (parentId: string, text: string) => send({ type: 'message-add', text, parentId }),
    edit: (messageId: string, text: string) => send({ type: 'message-edit', messageId, text }),
    remove: (messageId: string) => send({ type: 'message-delete', messageId }),
    resolve: (messageId: string, resolved: boolean) => send({ type: 'message-resolve', messageId, resolved }),
  }
}
