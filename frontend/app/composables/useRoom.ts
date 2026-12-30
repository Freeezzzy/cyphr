import type { LiveMessage } from '~/types/live'
import { loadPiano } from '~/audio/instruments'
import { loadSample } from '~/audio/samples'
import type { Room, StoredTrack, Suggestion, Track, UploadedSound } from '~/types/room'

// The room state is the single source of truth for tracks, notes, suggestions and tempo.
// It holds every pattern, but shows the components only the pattern I am working on
// (see usePatterns): tracks with their length and lock there, and its notes and suggestions.
// Every change goes through a function here or in useOwnership, which updates the state right
// away (where the sender may decide) and sends a command; the others apply it the same way.
export function useRoom() {
  const room = useState<Room | null>('room', () => null)
  const storedTracks = useState<StoredTrack[]>('tracks', () => [])
  const notes = useNotes()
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
  const suggestions = computed(() => inPattern(allSuggestions.value, patterns.current.value))

  function receive(message: LiveMessage) {
    handle(message)
    // The piano and the recorded sounds load in the background as soon as the room has one.
    if (storedTracks.value.some(track => track.sound === 'piano')) loadPiano()
    loadSampleSounds(storedTracks.value.map(track => track.sound))
  }

  function handle(message: LiveMessage) {
    switch (message.type) {
      case 'snapshot':
        room.value = message.room
        storedTracks.value = message.tracks
        notes.replace(message.notes)
        allSuggestions.value = Object.fromEntries(message.suggestions.map(s => [noteKey(s.patternId, s.trackId, s.start, s.pitch), s]))
        patterns.receive(message)
        presence.reset(message.peers)
        sounds.value = []
        message.sounds.forEach(addSound)
        loaded.value = true
        break
      case 'step-set': {
        const note = message.on ? { length: message.length ?? 1, velocity: message.velocity ?? DEFAULT_VELOCITY, muted: message.muted } : null
        return notes.apply(message.patternId, message.trackId, message.start, message.pitch, note)
      }
      case 'bpm':
        if (room.value) room.value = { ...room.value, bpm: message.bpm }
        break
      case 'member':
        // Someone was just invited or joined through the link.
        if (room.value && !room.value.members.some(m => m.id === message.member.id)) room.value = { ...room.value, members: [...room.value.members, message.member] }
        break
      case 'track':
        // An unknown id is a track someone just added.
        storedTracks.value = storedTracks.value.some(track => track.id === message.track.id)
          ? storedTracks.value.map(track => (track.id === message.track.id ? message.track : track))
          : [...storedTracks.value, message.track]
        // A moved track (Alt+↑/↓) has a new position: the channel rack shows them in order.
        storedTracks.value = [...storedTracks.value].sort((a, b) => a.position - b.position)
        // A released track has nobody to decide about suggestions any more.
        if (!message.track.ownerId) allSuggestions.value = without(allSuggestions.value, (_, s) => s.trackId !== message.track.id)
        break
      case 'track-removed':
        storedTracks.value = storedTracks.value.filter(track => track.id !== message.trackId)
        notes.drop(note => note.trackId === message.trackId)
        allSuggestions.value = without(allSuggestions.value, (_, s) => s.trackId !== message.trackId)
        break
      case 'pattern':
        notes.add(message.notes ?? [])
        return patterns.receive(message)
      case 'pattern-removed':
        notes.drop(note => note.patternId === message.patternId)
        allSuggestions.value = without(allSuggestions.value, key => !key.startsWith(`${message.patternId}:`))
        return patterns.receive(message)
      case 'cell': {
        // A shorter track loses the notes behind its new end (the server deletes them as well).
        const { patternId, trackId, steps } = message.cell
        const behind = (n: { patternId?: string; trackId: string; start: number }) => n.patternId === patternId && n.trackId === trackId && n.start >= steps
        notes.drop(behind)
        allSuggestions.value = without(allSuggestions.value, (_, s) => !behind(s))
        return patterns.receive(message)
      }
      case 'sound': return addSound(message.sound)
      case 'suggestion': return applySuggestion(message.trackId, message.start, message.pitch, message.suggestion, message.patternId)
      case 'resolved':
        allSuggestions.value = without(allSuggestions.value, (_, s) => !(s.patternId === message.patternId && s.trackId === message.trackId))
        if (message.accept) for (const s of message.suggestions) notes.apply(s.patternId, s.trackId, s.start, s.pitch, s.wanted ? { length: 1, velocity: DEFAULT_VELOCITY } : null)
        break
      case 'hover':
      case 'view':
      case 'join':
      case 'leave': return presence.receive(message)
    }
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
    notes.replace([])
    allSuggestions.value = {}
    sounds.value = []
    patterns.reset()
    presence.reset([])
  }

  function applySuggestion(trackId: string, start: number, pitch: number, suggestion: Suggestion | null, patternId = patterns.current.value) {
    const key = noteKey(patternId, trackId, start, pitch)
    allSuggestions.value = suggestion ? { ...allSuggestions.value, [key]: suggestion } : without(allSuggestions.value, k => k !== key)
  }

  // A step in the channel rack: a note of one step, or none.
  function setStep(trackId: string, start: number, on: boolean, pitch = DEFAULT_PITCH) {
    notes.set(trackId, start, pitch, on ? { length: 1, velocity: DEFAULT_VELOCITY } : null)
  }

  // Every client loads every sound of the room in the background, so it is ready when a track uses it.
  function addSound(sound: UploadedSound) {
    if (!room.value || sounds.value.some(known => known.id === sound.id)) return
    sounds.value = [...sounds.value, sound]
    loadSample(sound.id, `${useRuntimeConfig().public.apiBase}/api/rooms/${room.value.id}/sounds/${sound.id}`)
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

  // Name and knobs of my track; like the sound, the server sends the track back to everyone.
  function changeTrack(trackId: string, change: { name?: string; volume?: number; pan?: number }) {
    live.send({ type: 'track-change', trackId, ...change })
  }

  // A clone, as in FL Studio: the same sound and knobs, no notes. It is mine.
  function cloneTrack(track: Track) {
    const clone = { id: crypto.randomUUID(), name: `${track.name} 2`.slice(0, 24), sound: track.sound, steps: track.steps, volume: track.volume, pan: track.pan }
    live.send({ type: 'add-track', patternId: patterns.current.value, track: clone })
  }

  function setBpm(bpm: number) {
    if (!room.value) return
    room.value = { ...room.value, bpm }
    live.send({ type: 'bpm', bpm })
  }

  return {
    room: readonly(room),
    tracks,
    notes: notes.notes,
    suggestions,
    allNotes: readonly(notes.all),
    sounds: readonly(sounds),
    loaded: readonly(loaded),
    open,
    close,
    setStep,
    setBpm,
    addTrack,
    setSound,
    changeTrack,
    cloneTrack,
    deleteTrack: (trackId: string) => live.send({ type: 'track-delete', trackId }),
    // One place up (-1) or down (1); the server swaps it with its neighbour and tells everyone.
    moveTrack: (trackId: string, by: -1 | 1) => live.send({ type: 'track-move', trackId, by }),
    addSound,
    applySuggestion,
  }
}
