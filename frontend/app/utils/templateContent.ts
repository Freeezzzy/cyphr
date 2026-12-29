import type { Template, VersionContent } from '~/types/room'

// A style as the beat its room would start with (see insertTemplate in the backend), to listen to it
// before the room exists.
export function templateContent({ bpm, tracks }: Template): VersionContent {
  const patternId = 'preview'
  return {
    bpm,
    tracks: tracks.map(({ name, sound, volume = 80 }, position) => ({ id: name, name, sound, position, volume, pan: 0 })),
    patterns: [{ id: patternId, name: 'Beat', position: 0 }],
    cells: tracks.map(({ name, steps }) => ({ patternId, trackId: name, steps, locked: false })),
    notes: tracks.flatMap(track => track.notes.map((note) => {
      const [start, pitch, length] = typeof note === 'number' ? [note, DEFAULT_PITCH, 1] : note
      return { patternId, trackId: track.name, start, pitch, length, velocity: DEFAULT_VELOCITY, muted: false }
    })),
    clips: [],
  }
}
