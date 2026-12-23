// Which melodic tracks have their piano roll open, and which octave each shows. Personal view state:
// opening a roll changes nothing for the others. Notes outside the shown octave keep playing.
const DEFAULT_OCTAVE = 4

export function useRoll() {
  const open = useState<Record<string, boolean>>('rollOpen', () => ({}))
  const octaves = useState<Record<string, number>>('rollOctave', () => ({}))

  const octaveOf = (trackId: string) => octaves.value[trackId] ?? DEFAULT_OCTAVE
  // The twelve pitches of the shown octave, highest first, as on a piano roll.
  const pitchesOf = (trackId: string) => Array.from({ length: 12 }, (_, i) => (octaveOf(trackId) + 1) * 12 + 11 - i)

  return {
    open: readonly(open),
    octaveOf,
    pitchesOf,
    toggle: (trackId: string) => (open.value = { ...open.value, [trackId]: !open.value[trackId] }),
    show: (trackId: string) => (open.value = { ...open.value, [trackId]: true }),
    shift: (trackId: string, by: number) => (octaves.value = { ...octaves.value, [trackId]: Math.min(7, Math.max(1, octaveOf(trackId) + by)) }),
  }
}
