import type { WSContext } from 'hono/ws'
import type { Track } from '../storage/music.js'
import { claimTrack, deleteSuggestion, releaseTrack, resolveSuggestions, saveSuggestion } from '../storage/ownership.js'
import { broadcast, cellOf, type Connection, isPitch, isStep, type LiveRoom, logError, queueSave } from './state.js'

// Who owns what is decided by the database (see storage/ownership.ts), not by whoever was first
// to send. So these commands are not applied by the sender right away: everyone, the sender
// included, applies the result the server sends back.
export function announce(room: LiveRoom, track: Track | undefined) {
  if (!track) return
  room.tracks.set(track.id, { sound: track.sound, ownerId: track.ownerId })
  broadcast(room, null, { type: 'track', track })
}

// A new owner starts with the track locked in every pattern (the database did the same).
export function handleClaim(room: LiveRoom, connection: Connection, trackId: string) {
  if (!room.tracks.has(trackId)) return
  claimTrack(trackId, connection.user.id)
    .then((track) => {
      if (!track) return
      for (const [key, cell] of room.cells) {
        if (!key.endsWith(`:${trackId}`) || cell.locked) continue
        cell.locked = true
        broadcast(room, null, { type: 'cell', cell: { patternId: key.slice(0, -trackId.length - 1), trackId, ...cell } })
      }
      announce(room, track)
    })
    .catch(logError)
}

export function handleRelease(room: LiveRoom, connection: Connection, trackId: string) {
  if (!room.tracks.has(trackId)) return
  releaseTrack(trackId, connection.user.id).then(track => announce(room, track)).catch(logError)
}

// wanted: true = set the step, false = clear it, null = take my suggestion back.
// Only where the owner locked the track in this pattern, and not by the owner (who simply edits).
export function handleSuggest(room: LiveRoom, socket: WSContext, connection: Connection, patternId: string, trackId: string, start: number, pitch: number, wanted: boolean | null) {
  const track = room.tracks.get(trackId)
  const cell = cellOf(room, patternId, trackId)
  if (!track?.ownerId || !isStep(cell, start) || !cell.locked || !isPitch(track, pitch) || track.ownerId === connection.user.id) return
  const userId = connection.user.id
  const suggestion = typeof wanted === 'boolean' ? { patternId, trackId, start, pitch, wanted, userId } : null
  broadcast(room, socket, { type: 'suggestion', patternId, trackId, start, pitch, suggestion })
  queueSave(`suggestion:${patternId}:${trackId}:${start}:${pitch}`, () => (suggestion ? saveSuggestion(suggestion) : deleteSuggestion(patternId, trackId, start, pitch)))
}

// The owner accepts or rejects all open suggestions of a track in one pattern. Accepted ones become notes.
export function handleResolve(room: LiveRoom, connection: Connection, patternId: string, trackId: string, accept: boolean) {
  if (room.tracks.get(trackId)?.ownerId !== connection.user.id || !room.patterns.has(patternId) || typeof accept !== 'boolean') return
  resolveSuggestions(patternId, trackId, accept)
    .then(decided => broadcast(room, null, { type: 'resolved', patternId, trackId, accept, suggestions: decided }))
    .catch(logError)
}
