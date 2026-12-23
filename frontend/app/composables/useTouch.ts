import { useEventListener } from '@vueuse/core'

// Fingers on an editor (channel rack, piano roll, playlist): a swipe scrolls, a tap sets or chooses,
// resting the finger grabs. The mouse keeps its own way (pointer events); byFinger() tells them apart.
// Scrolling is left to the browser (touch-action: pan-x pan-y), so it keeps its momentum. Only once
// the finger has grabbed something, or two fingers zoom, the browser is told not to scroll: that works
// from a touchmove listener that may prevent (not passive), which is why this uses touch events.
export interface Point { clientX: number; clientY: number }
interface Gestures {
  // Is the finger on something these gestures are for? Without it: everywhere.
  accepts?: (target: HTMLElement) => boolean
  tap?: (at: Point) => void
  // The finger grabs what is under it; then move() follows it and drop() lets go.
  hold: (at: Point) => void
  move?: (at: Point) => void
  drop?: () => void
  // True: the finger grabs without resting first (a brush, a grip).
  direct?: (at: Point) => boolean
  // Two fingers: from where they landed; factor is how far they have moved apart since.
  pinch?: { start: (middle: Point) => void; move: (middle: Point, factor: number) => void }
}

const HOLD = 400 // ms the finger rests before it grabs
const SLOP = 10 // px a resting finger may tremble

// A pen counts as a finger where the browser sends touch events for it (iPad, Android).
export const byFinger = (event: PointerEvent) =>
  event.pointerType === 'touch' || (event.pointerType === 'pen' && !navigator.userAgent.includes('Windows'))

export function useTouch(root: () => HTMLElement | undefined, on: Gestures) {
  let state: 'idle' | 'waiting' | 'holding' | 'pinching' = 'idle'
  let finger = 0
  let start: Point = { clientX: 0, clientY: 0 }
  let direct = false
  let spread = 1
  let timer: ReturnType<typeof setTimeout> | undefined
  const targets = new Set<EventTarget>()

  const pair = (touches: TouchList) => {
    const [a, b] = [touches[0]!, touches[1]!]
    return {
      middle: { clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 },
      spread: Math.max(20, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)),
    }
  }

  function grab() {
    clearTimeout(timer)
    state = 'holding'
    navigator.vibrate?.(10)
    on.hold(start)
  }

  // The rest of the gesture is heard on the touched element itself: it still gets the events when
  // the gesture takes it off the page (a deleted clip).
  function listen(target: EventTarget) {
    targets.add(target)
    target.addEventListener('touchmove', move as EventListener, { passive: false })
    target.addEventListener('touchend', end as EventListener, { passive: false })
    target.addEventListener('touchcancel', cancel)
  }

  function reset() {
    clearTimeout(timer)
    state = 'idle'
    for (const target of targets) {
      target.removeEventListener('touchmove', move as EventListener)
      target.removeEventListener('touchend', end as EventListener)
      target.removeEventListener('touchcancel', cancel)
    }
    targets.clear()
  }

  function down(event: TouchEvent) {
    if (state === 'holding') return // a second finger does not disturb a drag
    if (event.touches.length > 1) {
      clearTimeout(timer)
      if (state === 'idle' && event.touches.length > 2) return
      state = on.pinch ? 'pinching' : 'idle'
      if (!on.pinch) return reset()
      if (event.cancelable) event.preventDefault()
      const two = pair(event.touches)
      spread = two.spread
      listen(event.target!)
      return on.pinch.start(two.middle)
    }
    reset()
    if (on.accepts && !on.accepts(event.target as HTMLElement)) return
    const touch = event.changedTouches[0]!
    finger = touch.identifier
    start = { clientX: touch.clientX, clientY: touch.clientY }
    direct = on.direct?.(start) ?? false
    state = 'waiting'
    timer = setTimeout(grab, HOLD)
    listen(event.target!)
  }

  function move(event: TouchEvent) {
    if (state === 'pinching') {
      if (event.cancelable) event.preventDefault()
      if (event.touches.length < 2) return
      const two = pair(event.touches)
      return on.pinch!.move(two.middle, two.spread / spread)
    }
    const touch = [...event.touches].find(t => t.identifier === finger)
    if (!touch || state === 'idle') return
    if (state === 'waiting') {
      const far = Math.hypot(touch.clientX - start.clientX, touch.clientY - start.clientY) > SLOP
      if (!direct) return far ? reset() : undefined // a swipe: the browser scrolls
      if (event.cancelable) event.preventDefault()
      if (!far) return
      grab()
    }
    if (event.cancelable) event.preventDefault()
    on.move?.(touch)
  }

  function end(event: TouchEvent) {
    if (state === 'pinching' ? event.touches.length : [...event.touches].some(t => t.identifier === finger)) return
    const was = state
    reset()
    // Prevented, or the browser would make a click out of it as well.
    if (was === 'holding' || (was === 'waiting' && on.tap)) event.preventDefault()
    if (was === 'holding') on.drop?.()
    else if (was === 'waiting') on.tap?.(start)
  }

  function cancel() {
    const was = state
    reset()
    if (was === 'holding') on.drop?.()
  }

  useEventListener(root, 'touchstart', down, { passive: false })
  // iOS only lets a gesture be prevented if such a listener was there before it began.
  useEventListener(root, 'touchmove', () => {}, { passive: false })
  onScopeDispose(reset)
}
