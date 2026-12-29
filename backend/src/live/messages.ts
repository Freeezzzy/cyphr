import { deleteMessage, editMessage, getMessage, insertMessage, type Message, resolveMessage, type Target } from '../storage/messages.js'
import { listPatterns } from '../storage/patterns.js'
import { broadcast, type Connection, type LiveRoom, logError, queueSave } from './state.js'

// The chat and the comments on tracks, patterns and clips. The server decides, like for ownership:
// everyone, the sender included, applies the message it sends back. The author is always whoever
// the connection belongs to, never a name from the browser.
const MAX_TEXT = 1000

// The text as it will be stored, or '' if it may not be. It stays plain text: the browser never shows it as HTML.
function cleanText(text: unknown) {
  const clean = typeof text === 'string' ? text.trim() : ''
  return clean.length <= MAX_TEXT ? clean : ''
}

// Only something that is in this room can be commented on.
function targetIn(room: LiveRoom, target: Target): Target | undefined {
  const places = { track: room.tracks, pattern: room.patterns, clip: room.clips }
  if (!Object.hasOwn(places, target.kind) || !places[target.kind].has(target.id)) return undefined
  return { kind: target.kind, id: target.id }
}

// Without target and parentId it is a chat message. An answer takes over the target of the comment it answers.
export function handleMessageAdd(room: LiveRoom, connection: Connection, command: { text: string; target?: Target; parentId?: string }) {
  const text = cleanText(command.text)
  const target = command.target ? targetIn(room, command.target) : undefined
  if (!text || (command.target && !target)) return
  // A clip placed a moment ago may still be on its way to the database: its comment waits in the same queue.
  queueSave(target?.kind === 'clip' ? `clip:${target.id}` : `messages:${room.id}`, async () => {
    const parent = command.parentId === undefined ? undefined : await getMessage(room.id, String(command.parentId))
    if (command.parentId !== undefined && (!parent?.target || parent.parentId)) return
    const message = await insertMessage(room.id, { userId: connection.user.id, text, target: parent?.target ?? target, parentId: parent?.id })
    broadcast(room, null, { type: 'message', message })
  })
}

export function handleMessageEdit(room: LiveRoom, connection: Connection, id: string, newText: string) {
  const text = cleanText(newText)
  if (!text || typeof id !== 'string') return
  editMessage(room.id, id, connection.user.id, text).then(message => message && broadcast(room, null, { type: 'message', message })).catch(logError)
}

export function handleMessageDelete(room: LiveRoom, connection: Connection, id: string) {
  if (typeof id !== 'string') return
  deleteMessage(room.id, id, connection.user.id).then(deleted => deleted && broadcast(room, null, { type: 'message-removed', messageId: id })).catch(logError)
}

// Whose track, pattern or clip it is: who owns, created or placed it.
async function ownerOf(room: LiveRoom, target: Target) {
  if (target.kind === 'track') return room.tracks.get(target.id)?.ownerId
  if (target.kind === 'clip') return room.clips.get(target.id)?.userId
  return (await listPatterns(room.id)).find(pattern => pattern.id === target.id)?.creatorId
}

// A comment is marked as done, or opened again, by its author or by whoever owns what it hangs on.
async function resolve(room: LiveRoom, userId: string, id: string, resolved: boolean): Promise<Message | undefined> {
  const message = await getMessage(room.id, id)
  if (!message?.target || message.parentId) return undefined
  if (message.userId !== userId && (await ownerOf(room, message.target)) !== userId) return undefined
  return resolveMessage(room.id, id, resolved ? userId : null)
}

export function handleMessageResolve(room: LiveRoom, connection: Connection, id: string, resolved: boolean) {
  if (typeof id !== 'string' || typeof resolved !== 'boolean') return
  resolve(room, connection.user.id, id, resolved).then(message => message && broadcast(room, null, { type: 'message', message })).catch(logError)
}
