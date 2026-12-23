import { useLocalStorage } from '@vueuse/core'

// Zooming an editor with the mouse wheel, as in FL Studio: Ctrl (or a pinch on a trackpad) makes
// the columns wider or narrower, Alt the rows taller or lower. The spot under the mouse stays where
// it is. The sizes are personal and kept in this browser, per editor.
type Range = { min: number; max: number; start: number }

export function useZoom(name: string, x: Range, y: Range) {
  const width = useLocalStorage(`cyphr-zoom-${name}-x`, x.start)
  const height = useLocalStorage(`cyphr-zoom-${name}-y`, y.start)
  const clamp = (value: number, range: Range) => Math.round(Math.min(range.max, Math.max(range.min, value)))

  async function onWheel(event: WheelEvent) {
    const horizontal = event.ctrlKey || event.metaKey
    if (!horizontal && !event.altKey) return
    event.preventDefault()
    const size = horizontal ? width : height
    const range = horizontal ? x : y
    const next = clamp(size.value * Math.exp(-(event.deltaY || event.deltaX) * 0.002), range)
    if (next === size.value) return
    // The scrolling window around the editor scrolls by as much as the spot under the mouse moves,
    // measured from the start of the grid (marked data-zoom-origin; the keyboard or lane names
    // beside it do not grow). Set after Vue has drawn the new size, or the browser cuts it short.
    const target = event.currentTarget as HTMLElement
    const scroller = target.closest<HTMLElement>('.overflow-auto')
    const origin = (target.querySelector<HTMLElement>('[data-zoom-origin]') ?? target).getBoundingClientRect()
    const at = horizontal ? event.clientX - origin.left : event.clientY - origin.top
    const shift = at * (next / size.value - 1)
    size.value = next
    if (!scroller) return
    await nextTick()
    if (horizontal) scroller.scrollLeft += shift
    else scroller.scrollTop += shift
  }

  return { width, height, onWheel, reset: () => ((width.value = x.start), (height.value = y.start)) }
}
