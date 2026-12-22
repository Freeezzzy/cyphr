import type { Context } from 'hono'
import type { WSContext, WSEvents } from 'hono/ws'
import type { Env } from './middleware.js'
import { type BoardObject, deleteObject, insertObject, type Member, updateObject } from './storage.js'

// What travels over the WebSocket. Every change is a small command, not the whole board.
// create, update and delete are stored; cursor, viewport and select only exist while someone is there.
// viewport: the canvas point in the middle of the window and the zoom, so others can follow.
type Viewport = { x: number; y: number; scale: number }
type Command =
  | { type: 'create'; object: BoardObject }
  | { type: 'update'; id: string; changes: Record<string, unknown> }
  | { type: 'delete'; id: string }
  | { type: 'cursor'; x: number; y: number }
  | { type: 'cursor-hide' }
  | ({ type: 'viewport' } & Viewport)
  | { type: 'select'; id: string | null }

// One room per board: everyone who has the board open right now.
// Every browser window is its own connection, with its own id.
// The server remembers the last viewport and selection, so whoever joins later sees them right away.
type Connection = { id: string; user: Member; viewport?: Viewport; selectedId?: string | null }
const rooms = new Map<string, Map<WSContext, Connection>>()

// What the others get to know about a connection.
function toPeer({ id, user, viewport, selectedId }: Connection) {
  return { connectionId: id, name: user.name, avatarUrl: user.avatarUrl, viewport, selectedId }
}

// Who is on a board right now, each person once, even with several windows open. For the overview.
export function liveMembers(boardId: string): Member[] {
  const users = [...(rooms.get(boardId)?.values() ?? [])].map(connection => connection.user)
  return [...new Map(users.map(user => [user.id, user])).values()]
}

// Only these fields may be changed, otherwise an update with "board_id" would move the object.
const EDITABLE = ['x', 'y', 'width', 'height', 'text', 'fontSize', 'bold', 'color']

// Changes are passed on right away, but only stored once nothing changed for SAVE_DELAY.
// Dragging sends a command per mouse movement; the database only sees the end result.
const SAVE_DELAY = 300
const pendingSaves = new Map<string, { changes: Record<string, unknown>; timer: ReturnType<typeof setTimeout> }>()

// Sends to everyone in the room except the sender, who has already applied the change.
function broadcast(boardId: string, sender: WSContext, message: object) {
  for (const socket of rooms.get(boardId)?.keys() ?? []) {
    if (socket !== sender) socket.send(JSON.stringify(message))
  }
}

// A WebSocket message has no response, so nobody would hear about a failed save. We log it at least.
function logError(error: unknown) {
  console.error('Saving failed:', error)
}

function scheduleSave(boardId: string, id: string, changes: Record<string, unknown>) {
  const pending = pendingSaves.get(id)
  clearTimeout(pending?.timer)
  const merged = { ...pending?.changes, ...changes }
  const timer = setTimeout(() => {
    pendingSaves.delete(id)
    updateObject(boardId, id, merged).catch(logError)
  }, SAVE_DELAY)
  pendingSaves.set(id, { changes: merged, timer })
}

function handle(boardId: string, socket: WSContext, connection: Connection, command: Command) {
  if (command.type === 'create' && typeof command.object?.id === 'string') {
    broadcast(boardId, socket, command)
    insertObject(boardId, command.object).catch(logError)
  }
  if (command.type === 'update' && typeof command.id === 'string') {
    const changes = Object.fromEntries(Object.entries(command.changes ?? {}).filter(([key]) => EDITABLE.includes(key)))
    broadcast(boardId, socket, { type: 'update', id: command.id, changes })
    scheduleSave(boardId, command.id, changes)
  }
  if (command.type === 'delete' && typeof command.id === 'string') {
    clearTimeout(pendingSaves.get(command.id)?.timer)
    pendingSaves.delete(command.id)
    broadcast(boardId, socket, command)
    deleteObject(boardId, command.id).catch(logError)
  }
  // Not stored at all: the others only need to know where the pointer is right now.
  if (command.type === 'cursor') {
    broadcast(boardId, socket, { type: 'cursor', connectionId: connection.id, x: command.x, y: command.y })
  }
  // The pointer left the window; the next movement brings it back.
  if (command.type === 'cursor-hide') broadcast(boardId, socket, { type: 'cursor-hide', connectionId: connection.id })
  if (command.type === 'viewport') {
    connection.viewport = { x: command.x, y: command.y, scale: command.scale }
    broadcast(boardId, socket, { type: 'viewport', connectionId: connection.id, ...connection.viewport })
  }
  if (command.type === 'select') {
    connection.selectedId = command.id
    broadcast(boardId, socket, { type: 'select', connectionId: connection.id, id: command.id })
  }
}

// Runs once per connection. Login and membership were already checked by the middleware,
// because opening a WebSocket starts as a normal HTTP request (the handshake).
export function liveConnection(c: Context<Env>): WSEvents {
  const boardId = c.req.param('id')!
  const connection: Connection = { id: crypto.randomUUID(), user: c.get('user') }
  return {
    // The newcomer learns who is already there; everyone else learns about the newcomer.
    onOpen(_event, socket) {
      if (!rooms.has(boardId)) rooms.set(boardId, new Map())
      const room = rooms.get(boardId)!
      socket.send(JSON.stringify({ type: 'presence', peers: [...room.values()].map(toPeer) }))
      room.set(socket, connection)
      broadcast(boardId, socket, { type: 'join', ...toPeer(connection) })
    },
    onMessage(event, socket) {
      try {
        handle(boardId, socket, connection, JSON.parse(String(event.data)))
      }
      catch (error) {
        console.error('Invalid message:', error)
      }
    },
    // Whoever leaves takes their cursor and their place in the list along.
    onClose(_event, socket) {
      const room = rooms.get(boardId)
      room?.delete(socket)
      if (room?.size === 0) rooms.delete(boardId)
      else broadcast(boardId, socket, { type: 'leave', connectionId: connection.id })
    },
  }
}
