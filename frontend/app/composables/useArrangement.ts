import type { SchedulerEvent } from '~/audio/scheduler'
import type { PlayMode } from '~/types/live'

// Melodic tracks look at these pitches (C1–C8); a drum only at its one pitch.
const MELODIC_PITCHES = Array.from({ length: 85 }, (_, i) => 24 + i)

// What sounds when: one pattern in a loop, or the song, where each clip plays its pattern
// from its bar on for as long as the clip is (repeating the pattern if the clip is longer).
// Inside a pattern every track loops over its own steps (the polymeter), counted from its start.
export function useArrangement() {
  const { tracks, allNotes, suggestions } = useRoom()
  const { current, cellOf } = usePatterns()
  const { clips, songBars, barsOf, clipBars, mutedLanes } = usePlaylist()

  // Where the song is at a global step, or null without clips. The song loops after its last clip.
  function songStep(step: number) {
    const total = songBars.value * STEPS_PER_BAR
    return total ? step % total : null
  }

  // Which patterns sound at a global step, and how far into each of them.
  function active(play: PlayMode, step: number): [string, number][] {
    if (play.mode === 'pattern') return [[play.patternId, step]]
    const at = songStep(step)
    if (at === null) return []
    const found: [string, number][] = []
    for (const clip of Object.values(clips.value)) {
      // Muted clips and the clips on lanes I muted stay silent.
      if (clip.muted || mutedLanes.value[clip.lane]) continue
      // A clip longer than its pattern plays the pattern again from the start.
      const from = clip.bar * STEPS_PER_BAR
      if (at >= from && at < from + clipBars(clip) * STEPS_PER_BAR) found.push([clip.patternId, (at - from) % (barsOf(clip.patternId) * STEPS_PER_BAR)])
    }
    return found
  }

  // How far into this pattern the music is at a global step, or null if it does not sound then.
  function patternStep(play: PlayMode, patternId: string, step: number) {
    return active(play, step).find(([id]) => id === patternId)?.[1] ?? null
  }

  // preview: open suggestions sound as if accepted, in the pattern I am working on.
  function eventsAt(play: PlayMode, step: number, muted: Record<string, boolean>, preview: boolean): SchedulerEvent[] {
    const events: SchedulerEvent[] = []
    for (const [patternId, local] of active(play, step)) {
      for (const track of tracks.value) {
        if (muted[track.id]) continue
        const at = local % cellOf(patternId, track.id).steps
        for (const pitch of isMelodic(track.sound) ? MELODIC_PITCHES : [DEFAULT_PITCH]) {
          const suggestion = preview && patternId === current.value ? suggestions.value[stepKey(track.id, at, pitch)] : undefined
          const note = suggestion ? (suggestion.wanted ? { length: 1, velocity: DEFAULT_VELOCITY } : undefined) : allNotes.value[noteKey(patternId, track.id, at, pitch)]
          if (note && !note.muted) events.push({ track, pitch, velocity: note.velocity, length: note.length })
        }
      }
    }
    return events
  }

  return { songStep, patternStep, eventsAt }
}
