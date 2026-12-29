import type { WSContext } from 'hono/ws'
import { broadcast, type Connection, type LiveRoom, type PlayMode, presentUserIds } from './state.js'

// Playing for everyone, by silent majority: someone proposes, a countdown runs, and it starts
// unless most of the others object in time. Alone in the room, it starts right away.
const COUNTDOWN = 5000
// How far ahead the common start lies: enough for the message to reach every client in time.
const LEAD = 800
// After a tempo change, everyone restarts together a moment later; until then each client
// would switch at a slightly different step and drift apart.
const RETEMPO_DELAY = 300
const retempoTimers = new Map<string, ReturnType<typeof setTimeout>>()

function proposalView(room: LiveRoom) {
  const p = room.proposal
  return p ? { id: p.id, userId: p.userId, endsAt: p.endsAt, objections: [...p.objections], play: p.play } : null
}

function announceProposal(room: LiveRoom, outcome?: 'started' | 'rejected' | 'cancelled') {
  broadcast(room, null, { type: 'proposal', proposal: proposalView(room), outcome })
}

function startGlobal(room: LiveRoom, userId: string, play: PlayMode) {
  room.global = { startAt: Date.now() + LEAD, bpm: room.bpm ?? 100, userId, ...play }
  broadcast(room, null, { type: 'global', play: room.global })
}

function endProposal(room: LiveRoom, outcome: 'started' | 'rejected' | 'cancelled') {
  if (!room.proposal) return
  clearTimeout(room.proposal.timer)
  const { userId, play } = room.proposal
  room.proposal = undefined
  announceProposal(room, outcome)
  if (outcome === 'started') startGlobal(room, userId, play)
}

// "Most of the others": more than half of everyone present except the one who proposed.
// With two people, one objection is enough; with four, two of the other three.
export function checkMajority(room: LiveRoom) {
  const p = room.proposal
  if (!p) return
  const others = [...presentUserIds(room)].filter(id => id !== p.userId)
  const against = others.filter(id => p.objections.has(id)).length
  if (against > others.length / 2) endProposal(room, 'rejected')
}

// What is played: one pattern in a loop (the one its proposer is looking at) or the whole song.
function toPlay(room: LiveRoom, play: PlayMode | undefined): PlayMode | undefined {
  if (play?.mode === 'song') return { mode: 'song' }
  if (play?.mode === 'pattern' && room.patterns.has(play.patternId)) return { mode: 'pattern', patternId: play.patternId }
}

export function handlePropose(room: LiveRoom, connection: Connection, wanted: PlayMode | undefined) {
  const play = toPlay(room, wanted)
  if (room.proposal || room.global || !play) return
  const userId = connection.user.id
  if (presentUserIds(room).size === 1) return startGlobal(room, userId, play)
  const endsAt = Date.now() + COUNTDOWN
  const timer = setTimeout(() => endProposal(room, 'started'), COUNTDOWN)
  room.proposal = { id: crypto.randomUUID(), userId, endsAt, objections: new Set(), timer, play }
  announceProposal(room)
}

export function handleObject(room: LiveRoom, connection: Connection, proposalId: string) {
  const p = room.proposal
  if (!p || p.id !== proposalId || p.userId === connection.user.id) return
  p.objections.add(connection.user.id)
  announceProposal(room)
  checkMajority(room)
}

// The one who proposed can take it back.
export function handleCancel(room: LiveRoom, connection: Connection) {
  if (room.proposal?.userId === connection.user.id) endProposal(room, 'cancelled')
}

// Stopping needs no vote: silence harms nobody, and everyone can still play for themselves.
export function handleStopGlobal(room: LiveRoom, connection: Connection) {
  if (!room.global) return
  room.global = undefined
  clearTimeout(retempoTimers.get(room.id))
  broadcast(room, null, { type: 'global', play: null, userId: connection.user.id })
}

// The beat was replaced (see versions.ts): what was played or proposed may not exist any more.
export function endPlay(room: LiveRoom) {
  clearTimeout(room.proposal?.timer)
  clearTimeout(retempoTimers.get(room.id))
  room.proposal = undefined
  room.global = undefined
}

// Called after every tempo change. While everyone plays, they restart together in the new tempo.
export function retempo(room: LiveRoom) {
  if (!room.global) return
  clearTimeout(retempoTimers.get(room.id))
  retempoTimers.set(room.id, setTimeout(() => {
    retempoTimers.delete(room.id)
    if (room.global) {
      const { startAt: _startAt, bpm: _bpm, userId, ...play } = room.global
      startGlobal(room, userId, play)
    }
  }, RETEMPO_DELAY))
}

// Clock sync: the client sends its own time, gets the server time back, and works out the difference.
export function handleTime(socket: WSContext, sent: number) {
  if (Number.isFinite(sent)) socket.send(JSON.stringify({ type: 'time', sent, server: Date.now() }))
}

// What a newcomer needs to join in: the running proposal and what is played for everyone.
export function globalSnapshot(room: LiveRoom) {
  return { proposal: proposalView(room), global: room.global ?? null }
}
