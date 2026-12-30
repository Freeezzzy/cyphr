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
      const trackSteps = stepsOf(clip.patternId, track.id)
      // A loop sounds on every step until the next note or the end of its track.
      const next = Math.min(trackSteps, ...notes.filter(n => n.patternId === note.patternId && n.trackId === track.id && !n.muted && n.start > note.start).map(n => n.start))
      const parts = loopBpm(track.sound)
        ? Array.from({ length: next - note.start }, (_, offset) => ({ track, pitch: note.pitch, velocity: note.velocity, length: 1, offset }))
        : [{ track, pitch: note.pitch, velocity: note.velocity, length: note.length }]
      for (let round = 0; round < length; round += patternSteps) {
        parts.forEach((part, offset) => {
          for (let at = note.start + offset; at < patternSteps && round + at < length; at += trackSteps) {
            const step = clip.bar * STEPS_PER_BAR + round + at
            events.set(step, [...(events.get(step) ?? []), part])
          }
        })
      }
    }
  }
  return (step: number) => events.get(step % (bars * STEPS_PER_BAR)) ?? []
}
