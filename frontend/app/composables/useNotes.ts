import type { Note } from '~/types/room'

// A set note: how many steps it lasts and how hard it is played (MIDI velocity, 1–127), and whether
// it is muted (mute tool of the piano roll). A drum always lasts one step; only melodic tracks use the length.
export type NoteValue = { length: number; velocity: number; muted?: boolean }
export const DEFAULT_VELOCITY = 100

// The key of a note in the pattern on screen. Drums always sit on DEFAULT_PITCH.
export function stepKey(trackId: string, start: number, pitch = DEFAULT_PITCH) {
  return `${trackId}:${start}:${pitch}`
}

// The key of a note in the whole room: the pattern comes first.
export function noteKey(patternId: string, trackId: string, start: number, pitch = DEFAULT_PITCH) {
  return `${patternId}:${stepKey(trackId, start, pitch)}`
}

// The parts of a room-wide key.
export function parseNoteKey(key: string) {
  const [patternId, trackId, start, pitch] = key.split(':')
  return { patternId: patternId!, trackId: trackId!, start: Number(start), pitch: Number(pitch) }
}

// The notes of every pattern in the room, by noteKey; a missing key is an empty step.
// notes: those of the pattern I am working on, keyed by stepKey.
// set() changes a note in that pattern for me right away, sends it to the others and remembers it for undo;
// apply() is how a change arrives, mine or someone else's.
export function useNotes() {
  const all = useState<Record<string, NoteValue>>('notes', () => ({}))
  const patterns = usePatterns()
  const live = useLive()
  const undo = useUndo()
  const notes = computed(() => inPattern(all.value, patterns.current.value))

  function apply(patternId: string, trackId: string, start: number, pitch: number, note: NoteValue | null) {
    const key = noteKey(patternId, trackId, start, pitch)
    all.value = note ? { ...all.value, [key]: note } : without(all.value, k => k !== key)
  }

  function add(list: Note[]) {
    const added = Object.fromEntries(list.map(n => [noteKey(n.patternId, n.trackId, n.start, n.pitch), { length: n.length, velocity: n.velocity, muted: n.muted }]))
    all.value = { ...all.value, ...added }
  }

  // patternId: another pattern than the one on screen (only undo needs that).
  function set(trackId: string, start: number, pitch: number, note: NoteValue | null, patternId = patterns.current.value) {
    const before = all.value[noteKey(patternId, trackId, start, pitch)] ?? null
    if (before || note) undo.record({ kind: 'note', patternId, trackId, start, pitch, before, after: note })
    apply(patternId, trackId, start, pitch, note)
    live.send({ type: 'step-set', patternId, trackId, start, pitch, on: !!note, ...note })
  }

  return {
    all,
    notes,
    apply,
    add,
    set,
    replace: (list: Note[]) => {
      all.value = {}
      add(list)
    },
    // Drops every note for which drop() says so (a deleted pattern, a shortened track).
    drop: (drop: (note: ReturnType<typeof parseNoteKey>) => boolean) => (all.value = without(all.value, key => !drop(parseNoteKey(key)))),
  }
}
