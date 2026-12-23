import { useLocalStorage } from '@vueuse/core'

// The width of a panel that can be dragged at one edge, as the browser and the pattern picker in
// FL Studio: drag the edge, or focus it and use the arrow keys (Shift: bigger steps); a double click
// sets it back. side: on which side of the screen the panel sits – dragging to the right makes a
// left panel wider and a right panel narrower. The width stays in this browser.
export const MIN_WIDTH = 160
export const MAX_WIDTH = 480

export function useDragWidth(name: string, start: number, side: 'left' | 'right' = 'left') {
  const width = useLocalStorage(`cyphr-pane-${name}`, start)
  const clamp = (value: number) => Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(value)))
  const sign = side === 'left' ? 1 : -1

  function drag(event: PointerEvent) {
    if (event.button !== 0) return
    const from = width.value
    const handle = event.currentTarget as HTMLElement
    handle.setPointerCapture(event.pointerId)
    const move = (e: PointerEvent) => (width.value = clamp(from + sign * (e.clientX - event.clientX)))
    handle.addEventListener('pointermove', move)
    handle.addEventListener('pointerup', () => handle.removeEventListener('pointermove', move), { once: true })
  }

  function onKey(event: KeyboardEvent) {
    const step = (event.shiftKey ? 40 : 10) * sign
    if (event.key === 'ArrowLeft') width.value = clamp(width.value - step)
    else if (event.key === 'ArrowRight') width.value = clamp(width.value + step)
    else return
    event.preventDefault()
  }

  return { width, drag, onKey, reset: () => (width.value = start) }
}
