// Keyboard use of a grid of pads (WAI-ARIA grid): Tab enters it once, the arrow keys move between pads.
// A lane is one row of pads (a track, or one pitch in the piano roll); the lanes are read from the page
// in their order, so the grid needs no list of them.
const MOVES: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }

export function useGridFocus(firstLane: () => string) {
  const state = ref({ lane: '', step: 0 })
  // Which pad can be reached with Tab: the last one focused, or the first of the first lane.
  const focus = computed(() => ({ lane: state.value.lane || firstLane(), step: state.value.step }))

  function set(lane: string, step: number) {
    state.value = { lane, step }
  }

  function onKeydown(event: KeyboardEvent) {
    const move = MOVES[event.key]
    if (!move || event.altKey) return
    event.preventDefault()
    const grid = event.currentTarget as HTMLElement
    const lanes = [...new Set([...grid.querySelectorAll<HTMLElement>('[data-lane]')].map(pad => pad.dataset.lane!))]
    const lane = lanes[Math.min(lanes.length - 1, Math.max(0, lanes.indexOf(focus.value.lane) + move[0]))]!
    const steps = grid.querySelectorAll(`[data-lane="${lane}"]`).length
    const step = Math.min(steps - 1, Math.max(0, focus.value.step + move[1]))
    set(lane, step)
    grid.querySelector<HTMLElement>(`[data-lane="${lane}"][data-step="${step}"]`)?.focus()
  }

  return { focus, set, onKeydown }
}
