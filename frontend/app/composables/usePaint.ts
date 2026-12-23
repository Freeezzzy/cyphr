// Painting steps in the channel rack, as in FL Studio. The left button on a step flips it, and
// dragging on along the same track does the same to every step passed over: set them, or clear them
// if the first step was cleared. The right button clears. The folded steps of a melodic track open
// the piano roll instead. On someone else's locked track a click is one suggestion, nothing is painted.
export function usePaint() {
  const { tracks, notes, setStep } = useRoom()
  const { suggests, pressStep } = useOwnership()
  const roll = useRoll()
  let paint: { trackId: string; on: boolean } | null = null

  // The pad under the pointer, found on the page (the pointer is captured by the grid while painting).
  function padAt(event: PointerEvent) {
    const pad = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-step]')
    return pad ? { element: pad, trackId: pad.dataset.track!, start: Number(pad.dataset.step) } : null
  }

  const isSet = (trackId: string, start: number) => notes.value[stepKey(trackId, start)] !== undefined

  function down(event: PointerEvent) {
    const pad = padAt(event)
    const track = tracks.value.find(t => t.id === pad?.trackId)
    if (!pad || !track || (event.button !== 0 && event.button !== 2)) return
    pad.element.focus()
    if (isMelodic(track.sound)) {
      if (event.button === 0) roll.show(track.id)
      return
    }
    if (suggests(track)) {
      if (event.button === 0 || isSet(track.id, pad.start)) pressStep(track, pad.start)
      return
    }
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
    paint = { trackId: track.id, on: event.button === 0 && !isSet(track.id, pad.start) }
    if (isSet(track.id, pad.start) !== paint.on) setStep(track.id, pad.start, paint.on)
  }

  function move(event: PointerEvent) {
    const pad = paint && padAt(event)
    if (paint && pad?.trackId === paint.trackId && isSet(pad.trackId, pad.start) !== paint.on) setStep(pad.trackId, pad.start, paint.on)
  }

  return { down, move, up: () => (paint = null) }
}
