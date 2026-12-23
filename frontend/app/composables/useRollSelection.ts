import type { Track } from '~/types/room'
import { HIGHEST_PITCH, LOWEST_PITCH, type RollNote, rollId, type useRollEditor } from './useRollEditor'

// What can be done with the selected notes of the piano roll: by key (useRollKeys) or, on a touch
// screen, with the buttons of the SelectionBar.
export function useRollSelection(track: Ref<Track | undefined>, editor: ReturnType<typeof useRollEditor>) {
  const { list, selected, replace, limit } = editor
  const { suggests } = useOwnership()

  const chosen = () => list.value.filter(n => selected.value.has(rollId(n)))
  const fits = (notes: RollNote[]) => notes.every(n => n.start >= 0 && n.start + n.length <= limit() && n.pitch >= LOWEST_PITCH && n.pitch <= HIGHEST_PITCH)
  const mine = computed(() => !!track.value && !suggests(track.value))
  const allMuted = computed(() => chosen().length > 0 && chosen().every(n => n.muted))

  function put(notes: RollNote[]) {
    if (!notes.length || !fits(notes)) return
    replace([], notes)
    selected.value = new Set(notes.map(rollId))
  }

  // The copies, right behind the selection.
  function copies() {
    const notes = chosen()
    const by = Math.max(...notes.map(n => n.start + n.length)) - Math.min(...notes.map(n => n.start))
    return notes.map(n => ({ ...n, start: n.start + by }))
  }

  return {
    chosen,
    fits,
    put,
    mine,
    allMuted,
    duplicate: () => put(copies()),
    // Not if the copies would reach beyond the longest a track can be.
    canDuplicate: computed(() => fits(copies())),
    toggleMute: () => replace([], chosen().map(n => ({ ...n, muted: !allMuted.value }))),
    clear: () => (selected.value = new Set()),
    remove() {
      replace(chosen(), [])
      selected.value = new Set()
    },
  }
}
