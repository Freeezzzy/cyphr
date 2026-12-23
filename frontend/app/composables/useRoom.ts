import type { LiveMessage } from '~/types/live'
import type { Room, Suggestion, Track } from '~/types/room'

// The key of a step in the notes and suggestions state.
export function stepKey(trackId: string, start: number) {
  return `${trackId}:${start}`
}

function without<T>(record: Record<string, T>, keep: (key: string, value: T) => boolean) {
  return Object.fromEntries(Object.entries(record).filter(([key, value]) => keep(key, value)))
}

// The room state is the single source of truth for tracks, notes, suggestions and tempo.
// Components only read it; every change goes through a function here or in useOwnership,
// which updates the state right away (where the sender may decide) and sends a command.
// The others get the same command and apply it the same way.
export function useRoom() {
  const room = useState<Room | null>('room', () => null)
  const tracks = useState<Track[]>('tracks', () => [])
  // Velocity per set step; a missing key is an empty step.
  const notes = useState<Record<string, number>>('notes', () => ({}))
  const suggestions = useState<Record<string, Suggestion>>('suggestions', () => ({}))
  const loaded = useState('roomLoaded', () => false)
  const live = useLive()
  const presence = usePresence()

  function receive(message: LiveMessage) {
    switch (message.type) {
      case 'snapshot':
        room.value = message.room
        tracks.value = message.tracks
        notes.value = Object.fromEntries(message.notes.map(note => [stepKey(note.trackId, note.start), note.velocity]))
        suggestions.value = Object.fromEntries(message.suggestions.map(s => [stepKey(s.trackId, s.start), s]))
        presence.reset(message.peers)
        loaded.value = true
        break
      case 'step-set': return applyStep(message.trackId, message.start, message.on)
      case 'bpm':
        if (room.value) room.value = { ...room.value, bpm: message.bpm }
        break
      case 'track':
        tracks.value = tracks.value.map(track => (track.id === message.track.id ? message.track : track))
        // A released track has nobody to decide about suggestions any more.
        if (!message.track.ownerId) suggestions.value = without(suggestions.value, (_, s) => s.trackId !== message.track.id)
        break
      case 'suggestion': return applySuggestion(message.trackId, message.start, message.suggestion)
      case 'resolved':
        suggestions.value = without(suggestions.value, (_, s) => s.trackId !== message.trackId)
        if (message.accept) for (const s of message.suggestions) applyStep(s.trackId, s.start, s.wanted)
        break
      case 'hover':
      case 'join':
      case 'leave': return presence.receive(message)
    }
  }

  // Opens a room. Everything else arrives over the live connection, starting with the snapshot.
  // also: one more listener for every message (playing for everyone, see useTogether).
  function open(roomId: string, also: (message: LiveMessage) => void) {
    loaded.value = false
    live.connect(roomId, (message) => {
      receive(message)
      also(message)
    })
  }

  function close() {
    live.disconnect()
    room.value = null
    tracks.value = []
    notes.value = {}
    suggestions.value = {}
    presence.reset([])
  }

  function applyStep(trackId: string, start: number, on: boolean) {
    const key = stepKey(trackId, start)
    notes.value = on ? { ...notes.value, [key]: 100 } : without(notes.value, k => k !== key)
  }

  function applySuggestion(trackId: string, start: number, suggestion: Suggestion | null) {
    const key = stepKey(trackId, start)
    suggestions.value = suggestion ? { ...suggestions.value, [key]: suggestion } : without(suggestions.value, k => k !== key)
  }

  function setStep(trackId: string, start: number, on: boolean) {
    applyStep(trackId, start, on)
    live.send({ type: 'step-set', trackId, start, on })
  }

  function setBpm(bpm: number) {
    if (!room.value) return
    room.value = { ...room.value, bpm }
    live.send({ type: 'bpm', bpm })
  }

  return {
    room: readonly(room),
    tracks: readonly(tracks),
    notes: readonly(notes),
    suggestions: readonly(suggestions),
    loaded: readonly(loaded),
    open,
    close,
    setStep,
    setBpm,
    applySuggestion,
  }
}
