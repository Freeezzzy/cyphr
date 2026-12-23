import type { Ref } from 'vue'

// What can be done with the selected clips of the playlist: by key (usePlaylistKeys) or, on a touch
// screen, with the buttons of the SelectionBar.
export function usePlaylistSelection(selected: Ref<string[]>) {
  const { clips, clipBars, place, remove, setMuted } = usePlaylist()
  const { select } = usePatterns()
  const { show } = useWindows()

  const chosen = computed(() => selected.value.map(id => clips.value[id]).filter(clip => !!clip))
  const allMuted = computed(() => chosen.value.length > 0 && chosen.value.every(clip => clip.muted))

  return {
    chosen,
    allMuted,
    remove() {
      chosen.value.forEach(clip => remove(clip.id))
      selected.value = []
    },
    // The copies lie right behind the selection and are selected then.
    duplicate() {
      const from = Math.min(...chosen.value.map(clip => clip.bar))
      const span = Math.max(...chosen.value.map(clip => clip.bar + clipBars(clip))) - from
      selected.value = chosen.value.map(clip => place(clip.patternId, clip.lane, clip.bar + span, clip.length ?? null).id)
    },
    toggleMute() {
      const muted = !allMuted.value
      chosen.value.forEach(clip => setMuted(clip, muted))
    },
    clear: () => (selected.value = []),
    // The pattern of the selected clip, in the channel rack.
    openPattern() {
      if (chosen.value[0]) select(chosen.value[0].patternId)
      show('rack')
    },
  }
}
