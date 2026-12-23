import type { WSContext } from 'hono/ws'
import type { Track } from '../storage/music.js'
import { claimTrack, deleteSuggestion, lockTrack, releaseTrack, resolveSuggestions, saveSuggestion } from '../storage/ownership.js'
import { broadcast, type Connection, isPitch, isStep, type LiveRoom, logError, queueSave } from './state.js'

// Who owns what is decided by the database (see storage/ownership.ts), not by whoever was first
// to send. So these commands are not applied by the sender right away: everyone, the sender
// included, applies the result the server sends back.
export function announce(room: LiveRoom, track: Track | undefined) {
  if (!track) return
  room.tracks.set(track.id, { steps: track.steps, sound: track.sound, ownerId: track.ownerId, locked: track.locked })
  broadcast(room, null, { type: 'track', track })
}

export function handleClaim(room: LiveRoom, connection: Connection, trackId: string) {
  if (!room.tracks.has(trackId)) return
  claimTrack(trackId, connection.user.id).then(track => announce(room, track)).catch(logError)
}

export function handleRelease(room: LiveRoom, connection: Connection, trackId: string) {
  if (!room.tracks.has(trackId)) return
  releaseTrack(trackId, connection.user.id).then(track => announce(room, track)).catch(logError)
}

export function handleLock(room: LiveRoom, connection: Connection, trackId: string, locked: boolean) {
  if (!room.tracks.has(trackId) || typeof locked !== 'boolean') return
  lockTrack(trackId, connection.user.id, locked).then(track => announce(room, track)).catch(logError)
}

// wanted: true = set the step, false = clear it, null = take my suggestion back.
// Only on locked tracks, and not by the owner (who simply edits).
export function handleSuggest(room: LiveRoom, socket: WSContext, connection: Connection, trackId: string, start: number, pitch: number, wanted: boolean | null) {
  const rules = room.tracks.get(trackId)
  if (!isStep(rules, start) || !isPitch(rules, pitch) || !rules.locked || rules.ownerId === connection.user.id) return
  const userId = connection.user.id
  const suggestion = typeof wanted === 'boolean' ? { trackId, start, pitch, wanted, userId } : null
  broadcast(room, socket, { type: 'suggestion', trackId, start, pitch, suggestion })
  queueSave(`suggestion:${trackId}:${start}:${pitch}`, () => (suggestion ? saveSuggestion(suggestion) : deleteSuggestion(trackId, start, pitch)))
}

// The owner accepts or rejects all open suggestions of a track. Accepted ones become notes.
export function handleResolve(room: LiveRoom, connection: Connection, trackId: string, accept: boolean) {
  if (room.tracks.get(trackId)?.ownerId !== connection.user.id || typeof accept !== 'boolean') return
  resolveSuggestions(trackId, accept)
    .then(decided => broadcast(room, null, { type: 'resolved', trackId, accept, suggestions: decided }))
    .catch(logError)
}
