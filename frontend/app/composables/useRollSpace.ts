import type { Track } from '~/types/room'

// How far the piano roll reaches, as in FL Studio, where the roll goes on behind the end of the pattern:
// one more bar behind the end of the track, up to MAX_STEPS. A note placed, painted, moved or pasted
// there makes the track longer in this pattern, to the end of that bar; behind it a free bar appears again.
// It never gets shorter by itself (the steps handle in the channel rack does that).
// On someone else's locked track nothing grows: there I can only suggest, within its length.
export const MAX_STEPS = 64

export function useRollSpace(track: Ref<Track | undefined>) {
  const { suggests } = useOwnership()
  const { setSteps } = usePatterns()

  const limit = () => {
    const t = track.value
    if (!t) return 0
    return suggests(t) ? t.steps : Math.max(t.steps, Math.min(MAX_STEPS, t.steps + STEPS_PER_BAR))
  }

  // Sent before the note: the server takes the new length at once, so the note behind the old end passes.
  function grow(end: number) {
    const t = track.value
    if (t && end > t.steps) setSteps(t.id, Math.min(MAX_STEPS, Math.ceil(end / STEPS_PER_BAR) * STEPS_PER_BAR))
  }

  return { limit, grow }
}
