// The song: how long each pattern is, and (soon) where its clips lie.
export const STEPS_PER_BAR = 16

export function usePlaylist() {
  const { allNotes } = useRoom()
  const { patterns, cellOf } = usePatterns()

  // How many bars the notes of a pattern need: its longest track that has a note in it.
  function contentBars(patternId: string) {
    let steps = 0
    for (const key of Object.keys(allNotes.value)) {
      const [pattern, trackId] = key.split(':')
      if (pattern === patternId) steps = Math.max(steps, cellOf(patternId, trackId!).steps)
    }
    return Math.max(1, Math.ceil(steps / STEPS_PER_BAR))
  }

  // A pattern is as long as its notes, or longer if someone set more bars.
  function barsOf(patternId: string) {
    const set = patterns.value.find(p => p.id === patternId)?.bars ?? 0
    return Math.max(set, contentBars(patternId))
  }

  return { contentBars, barsOf }
}
