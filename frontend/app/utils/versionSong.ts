import type { SchedulerEvent } from '~/audio/scheduler'
import type { VersionContent } from '~/types/room'

// Works out once what sounds on which step of a saved version, by the same rules as the live room
// (see useArrangement): tracks loop inside their pattern, patterns inside their clip, the song at its end.
// Without clips there is no song; then it is the first pattern.
export function versionSong({ tracks, patterns, cells, notes, clips }: VersionContent) {
  const stepsOf = (patternId: string, trackId: string) => cells.find(c => c.patternId === patternId && c.trackId === trackId)?.steps ?? DEFAULT_STEPS
  const barsOf = (patternId: string) => Math.max(1, patterns.find(p => p.id === patternId)?.bars ?? 0,
    ...notes.filter(n => n.patternId === patternId).map(n => Math.ceil(stepsOf(patternId, n.trackId) / STEPS_PER_BAR)))
  const placed = clips.length ? clips : [{ patternId: patterns[0]!.id, bar: 0, length: null, muted: false }]

  const events = new Map<number, SchedulerEvent[]>()
  let bars = 1
  for (const clip of placed) {
    const patternSteps = barsOf(clip.patternId) * STEPS_PER_BAR
    const length = (clip.length ?? barsOf(clip.patternId)) * STEPS_PER_BAR
    bars = Math.max(bars, clip.bar + length / STEPS_PER_BAR)
    if (clip.muted) continue
    for (const note of notes) {
      const track = tracks.find(t => t.id === note.trackId)
      if (note.patternId !== clip.patternId || note.muted || !track) continue
      for (let round = 0; round < length; round += patternSteps) {
        for (let at = note.start; at < patternSteps && round + at < length; at += stepsOf(clip.patternId, track.id)) {
          const step = clip.bar * STEPS_PER_BAR + round + at
          events.set(step, [...(events.get(step) ?? []), { track, pitch: note.pitch, velocity: note.velocity, length: note.length }])
        }
      }
    }
  }
  return (step: number) => events.get(step % (bars * STEPS_PER_BAR)) ?? []
}
