import type { LiveMessage } from '~/types/live'
import { loadPiano } from '~/audio/instruments'
import { loadSample } from '~/audio/samples'
import type { Room, Suggestion, Track, UploadedSound } from '~/types/room'

// The key of a note in the notes and suggestions state. Drums always sit on DEFAULT_PITCH.
export function stepKey(trackId: string, start: number, pitch = DEFAULT_PITCH) {
  return `${trackId}:${start}:${pitch}`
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
  const sounds = useState<UploadedSound[]>('sounds', () => [])
  const loaded = useState('roomLoaded', () => false)
  const live = useLive()
  const presence = usePresence()

  function receive(message: LiveMessage) {
    handle(message)
    // The piano loads in the background as soon as the room has one.
    if (tracks.value.some(track => track.sound === 'piano')) loadPiano()
  }

  function handle(message: LiveMessage) {
    switch (message.type) {
      case 'snapshot':
        room.value = message.room
        tracks.value = message.tracks
        notes.value = Object.fromEntries(message.notes.map(note => [stepKey(note.trackId, note.start, note.pitch), note.velocity]))
        suggestions.value = Object.fromEntries(message.suggestions.map(s => [stepKey(s.trackId, s.start, s.pitch), s]))
        presence.reset(message.peers)
        sounds.value = []
        message.sounds.forEach(addSound)
        loaded.value = true
        break
      case 'step-set': return applyStep(message.trackId, message.start, message.on, message.pitch)
      case 'bpm':
        if (room.value) room.value = { ...room.value, bpm: message.bpm }
        break
      case 'track':
        // An unknown id is a track someone just added.
        tracks.value = tracks.value.some(track => track.id === message.track.id)
          ? tracks.value.map(track => (track.id === message.track.id ? message.track : track))
          : [...tracks.value, message.track]
        // A released track has nobody to decide about suggestions any more.
        if (!message.track.ownerId) suggestions.value = without(suggestions.value, (_, s) => s.trackId !== message.track.id)
        break
      case 'sound': return addSound(message.sound)
      case 'suggestion': return applySuggestion(message.trackId, message.start, message.pitch, message.suggestion)
      case 'resolved':
        suggestions.value = without(suggestions.value, (_, s) => s.trackId !== message.trackId)
        if (message.accept) for (const s of message.suggestions) applyStep(s.trackId, s.start, s.wanted, s.pitch)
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
    sounds.value = []
    presence.reset([])
  }

  function applyStep(trackId: string, start: number, on: boolean, pitch = DEFAULT_PITCH) {
    const key = stepKey(trackId, start, pitch)
    notes.value = on ? { ...notes.value, [key]: 100 } : without(notes.value, k => k !== key)
  }

  function applySuggestion(trackId: string, start: number, pitch: number, suggestion: Suggestion | null) {
    const key = stepKey(trackId, start, pitch)
    suggestions.value = suggestion ? { ...suggestions.value, [key]: suggestion } : without(suggestions.value, k => k !== key)
  }

  function setStep(trackId: string, start: number, on: boolean, pitch = DEFAULT_PITCH) {
    applyStep(trackId, start, on, pitch)
    live.send({ type: 'step-set', trackId, start, pitch, on })
  }

  // Every client loads every sound of the room in the background, so it is ready when a track uses it.
  function addSound(sound: UploadedSound) {
    if (!room.value || sounds.value.some(known => known.id === sound.id)) return
    sounds.value = [...sounds.value, sound]
    loadSample(sound.id, `${useRuntimeConfig().public.apiBase}/rooms/${room.value.id}/sounds/${sound.id}`)
  }

  // Adding a track and changing its sound are decided by the server, like ownership:
  // the track arrives back as a track message, for me as for everyone.
  function addTrack(name: string, sound: string, steps: number) {
    live.send({ type: 'add-track', track: { id: crypto.randomUUID(), name, sound, steps } })
  }

  function setSound(trackId: string, sound: string) {
    live.send({ type: 'set-sound', trackId, sound })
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
    sounds: readonly(sounds),
    loaded: readonly(loaded),
    open,
    close,
    setStep,
    setBpm,
    addTrack,
    setSound,
    addSound,
    applySuggestion,
  }
}
