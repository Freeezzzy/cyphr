import type { LiveMessage } from '~/types/live'
import type { Room, Track } from '~/types/room'

// The key of a step in the notes state.
export function stepKey(trackId: string, start: number) {
  return `${trackId}:${start}`
}

// The room state is the single source of truth for tracks, notes and tempo.
// Components only read it; every change goes through one of the functions below,
// which update the state right away and then send it as a command over the live connection.
// The others get the same command and apply it the same way.
export function useRoom() {
  const room = useState<Room | null>('room', () => null)
  const tracks = useState<Track[]>('tracks', () => [])
  // Velocity per set step; a missing key is an empty step.
  const notes = useState<Record<string, number>>('notes', () => ({}))
  const loaded = useState('roomLoaded', () => false)
  const live = useLive()
  const presence = usePresence()

  function receive(message: LiveMessage) {
    if (message.type === 'snapshot') {
      room.value = message.room
      tracks.value = message.tracks
      notes.value = Object.fromEntries(message.notes.map(note => [stepKey(note.trackId, note.start), note.velocity]))
      presence.reset(message.peers)
      loaded.value = true
    }
    else if (message.type === 'step-set') applyStep(message.trackId, message.start, message.on)
    else if (message.type === 'bpm') {
      if (room.value) room.value = { ...room.value, bpm: message.bpm }
    }
    else presence.receive(message)
  }

  // Opens a room. Everything else arrives over the live connection, starting with the snapshot.
  function open(roomId: string) {
    loaded.value = false
    live.connect(roomId, receive)
  }

  function close() {
    live.disconnect()
    room.value = null
    tracks.value = []
    notes.value = {}
    presence.reset([])
  }

  function applyStep(trackId: string, start: number, on: boolean) {
    const key = stepKey(trackId, start)
    if (on) notes.value = { ...notes.value, [key]: 100 }
    else {
      const { [key]: _removed, ...rest } = notes.value
      notes.value = rest
    }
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

  return { room: readonly(room), tracks: readonly(tracks), notes: readonly(notes), loaded: readonly(loaded), open, close, setStep, setBpm }
}
