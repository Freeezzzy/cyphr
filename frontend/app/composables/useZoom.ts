import { useLocalStorage } from '@vueuse/core'

// Zooming an editor with the mouse wheel, as in FL Studio: Ctrl (or a pinch on a trackpad) makes
// the columns wider or narrower, Alt the rows taller or lower. The spot under the mouse stays where
// it is. Two fingers on a touch screen zoom both at once and scroll along (pinch, see useTouch).
// The sizes are personal and kept in this browser, per editor.
type Range = { min: number; max: number; start: number }

// grid: the element that grows, for zooming with two fingers.
export function useZoom(name: string, x: Range, y: Range, grid?: () => HTMLElement | undefined) {
  const width = useLocalStorage(`cyphr-zoom-${name}-x`, x.start)
  const height = useLocalStorage(`cyphr-zoom-${name}-y`, y.start)
  const clamp = (value: number, range: Range) => Math.round(Math.min(range.max, Math.max(range.min, value)))

  // Sets a new size; the scrolling window around the editor scrolls by as much as the spot under
  // the mouse moves, measured from the start of the grid (marked data-zoom-origin; the keyboard or
  // lane names beside it do not grow). Set after Vue has drawn the new size, or the browser cuts it short.
  async function zoomTo(horizontal: boolean, wanted: number, event: Point, target: HTMLElement) {
    const size = horizontal ? width : height
    const next = clamp(wanted, horizontal ? x : y)
    if (next === size.value) return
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

  // Two fingers: the spot of the grid that was between them when they landed (in columns and rows)
  // stays between them, however far they move apart or along.
  let held = { column: 0, row: 0, width: 0, height: 0 }
  const pinch = {
    start(middle: Point) {
      const box = grid!()!.getBoundingClientRect()
      held = { column: (middle.clientX - box.left) / width.value, row: (middle.clientY - box.top) / height.value, width: width.value, height: height.value }
    },
    async move(middle: Point, factor: number) {
      width.value = clamp(held.width * factor, x)
      height.value = clamp(held.height * factor, y)
      await nextTick()
      const scroller = grid!()?.closest<HTMLElement>('.overflow-auto')
      if (!scroller) return
      const box = grid!()!.getBoundingClientRect()
      scroller.scrollLeft += box.left + held.column * width.value - middle.clientX
      scroller.scrollTop += box.top + held.row * height.value - middle.clientY
    },
  }

  function onWheel(event: WheelEvent) {
    const horizontal = event.ctrlKey || event.metaKey
    if (!horizontal && !event.altKey) return
    event.preventDefault()
    zoomTo(horizontal, (horizontal ? width : height).value * Math.exp(-(event.deltaY || event.deltaX) * 0.002), event, event.currentTarget as HTMLElement)
  }

  return {
    width,
    height,
    onWheel,
    pinch,
    // The zoom tool: a click makes the columns wider by factor (narrower with a factor below 1).
    zoomAt: (event: Point, factor: number, grid: HTMLElement) => zoomTo(true, width.value * factor, event, grid),
    reset: () => ((width.value = x.start), (height.value = y.start)),
  }
}
