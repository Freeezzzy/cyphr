import type { LiveMessage } from '~/types/live'
import { loadPiano } from '~/audio/instruments'
import { loadSample } from '~/audio/samples'
import type { Room, StoredTrack, Suggestion, Track, UploadedSound } from '~/types/room'

// The key of a note in the pattern on screen. Drums always sit on DEFAULT_PITCH.
export function stepKey(trackId: string, start: number, pitch = DEFAULT_PITCH) {
  return `${trackId}:${start}:${pitch}`
}

// The key of a note in the whole room: the pattern comes first.
export function noteKey(patternId: string, trackId: string, start: number, pitch = DEFAULT_PITCH) {
  return `${patternId}:${stepKey(trackId, start, pitch)}`
}

function without<T>(record: Record<string, T>, keep: (key: string, value: T) => boolean) {
  return Object.fromEntries(Object.entries(record).filter(([key, value]) => keep(key, value)))
}

// Only the part of a room-wide record that belongs to one pattern, keyed without the pattern.
function inPattern<T>(record: Record<string, T>, patternId: string) {
  const prefix = `${patternId}:`
  return Object.fromEntries(Object.entries(record).filter(([key]) => key.startsWith(prefix)).map(([key, value]) => [key.slice(prefix.length), value]))
}

// The room state is the single source of truth for tracks, notes, suggestions and tempo.
// It holds every pattern, but shows the components only the pattern I am working on
// (see usePatterns): tracks with their length and lock there, and its notes and suggestions.
// Every change goes through a function here or in useOwnership, which updates the state right
// away (where the sender may decide) and sends a command; the others apply it the same way.
export function useRoom() {
  const room = useState<Room | null>('room', () => null)
  const storedTracks = useState<StoredTrack[]>('tracks', () => [])
  // Velocity per set step, by noteKey; a missing key is an empty step.
  const allNotes = useState<Record<string, number>>('notes', () => ({}))
  const allSuggestions = useState<Record<string, Suggestion>>('suggestions', () => ({}))
  const sounds = useState<UploadedSound[]>('sounds', () => [])
  const loaded = useState('roomLoaded', () => false)
  const live = useLive()
  const presence = usePresence()
  const patterns = usePatterns()

  const tracks = computed<Track[]>(() => storedTracks.value.map((track) => {
    const cell = patterns.cellOf(patterns.current.value, track.id)
    return { ...track, steps: cell.steps, locked: !!track.ownerId && cell.locked }
  }))
  const notes = computed(() => inPattern(allNotes.value, patterns.current.value))
  const suggestions = computed(() => inPattern(allSuggestions.value, patterns.current.value))

  function receive(message: LiveMessage) {
    handle(message)
    // The piano loads in the background as soon as the room has one.
    if (storedTracks.value.some(track => track.sound === 'piano')) loadPiano()
  }

  function handle(message: LiveMessage) {
    switch (message.type) {
      case 'snapshot':
        room.value = message.room
        storedTracks.value = message.tracks
        allNotes.value = Object.fromEntries(message.notes.map(n => [noteKey(n.patternId, n.trackId, n.start, n.pitch), n.velocity]))
        allSuggestions.value = Object.fromEntries(message.suggestions.map(s => [noteKey(s.patternId, s.trackId, s.start, s.pitch), s]))
        patterns.receive(message)
        presence.reset(message.peers)
        sounds.value = []
        message.sounds.forEach(addSound)
        loaded.value = true
        break
      case 'step-set': return applyStep(message.patternId, message.trackId, message.start, message.on, message.pitch)
      case 'bpm':
        if (room.value) room.value = { ...room.value, bpm: message.bpm }
        break
      case 'track':
        // An unknown id is a track someone just added.
        storedTracks.value = storedTracks.value.some(track => track.id === message.track.id)
          ? storedTracks.value.map(track => (track.id === message.track.id ? message.track : track))
          : [...storedTracks.value, message.track]
        // A released track has nobody to decide about suggestions any more.
        if (!message.track.ownerId) allSuggestions.value = without(allSuggestions.value, (_, s) => s.trackId !== message.track.id)
        break
      case 'pattern':
        for (const n of message.notes ?? []) allNotes.value = { ...allNotes.value, [noteKey(n.patternId, n.trackId, n.start, n.pitch)]: n.velocity }
        return patterns.receive(message)
      case 'pattern-removed':
        allNotes.value = without(allNotes.value, key => !key.startsWith(`${message.patternId}:`))
        allSuggestions.value = without(allSuggestions.value, key => !key.startsWith(`${message.patternId}:`))
        return patterns.receive(message)
      case 'cell': {
        // A shorter track loses the notes behind its new end (the server deletes them as well).
        const { patternId, trackId, steps } = message.cell
        const behind = (n: { patternId?: string; trackId: string; start: number }) => n.patternId === patternId && n.trackId === trackId && n.start >= steps
        allNotes.value = without(allNotes.value, key => !behind(parseKey(key)))
        allSuggestions.value = without(allSuggestions.value, (_, s) => !behind(s))
        return patterns.receive(message)
      }
      case 'sound': return addSound(message.sound)
      case 'suggestion': return applySuggestion(message.trackId, message.start, message.pitch, message.suggestion, message.patternId)
      case 'resolved':
        allSuggestions.value = without(allSuggestions.value, (_, s) => !(s.patternId === message.patternId && s.trackId === message.trackId))
        if (message.accept) for (const s of message.suggestions) applyStep(s.patternId, s.trackId, s.start, s.wanted, s.pitch)
        break
      case 'hover':
      case 'view':
      case 'join':
      case 'leave': return presence.receive(message)
    }
  }

  function parseKey(key: string) {
    const [patternId, trackId, start] = key.split(':')
    return { patternId, trackId: trackId!, start: Number(start) }
  }

  // Opens a room. Everything else arrives over the live connection, starting with the snapshot.
  // also: one more listener for every message (playing for everyone and the song, see the room page).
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
    storedTracks.value = []
    allNotes.value = {}
    allSuggestions.value = {}
    sounds.value = []
    patterns.reset()
    presence.reset([])
  }

  function applyStep(patternId: string, trackId: string, start: number, on: boolean, pitch = DEFAULT_PITCH) {
    const key = noteKey(patternId, trackId, start, pitch)
    allNotes.value = on ? { ...allNotes.value, [key]: 100 } : without(allNotes.value, k => k !== key)
  }

  function applySuggestion(trackId: string, start: number, pitch: number, suggestion: Suggestion | null, patternId = patterns.current.value) {
    const key = noteKey(patternId, trackId, start, pitch)
    allSuggestions.value = suggestion ? { ...allSuggestions.value, [key]: suggestion } : without(allSuggestions.value, k => k !== key)
  }

  function setStep(trackId: string, start: number, on: boolean, pitch = DEFAULT_PITCH) {
    const patternId = patterns.current.value
    applyStep(patternId, trackId, start, on, pitch)
    live.send({ type: 'step-set', patternId, trackId, start, pitch, on })
  }

  // Every client loads every sound of the room in the background, so it is ready when a track uses it.
  function addSound(sound: UploadedSound) {
    if (!room.value || sounds.value.some(known => known.id === sound.id)) return
    sounds.value = [...sounds.value, sound]
    loadSample(sound.id, `${useRuntimeConfig().public.apiBase}/rooms/${room.value.id}/sounds/${sound.id}`)
  }

  // Adding a track and changing its sound are decided by the server, like ownership:
  // the track arrives back as a track message, for me as for everyone.
  // Its length counts in the pattern I am working on.
  function addTrack(name: string, sound: string, steps: number) {
    live.send({ type: 'add-track', patternId: patterns.current.value, track: { id: crypto.randomUUID(), name, sound, steps } })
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
    tracks,
    notes,
    suggestions,
    allNotes: readonly(allNotes),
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
