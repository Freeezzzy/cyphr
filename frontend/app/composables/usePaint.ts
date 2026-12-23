// Painting steps in the channel rack, as in FL Studio. The left button on a step flips it, and
// dragging on along the same track does the same to every step passed over: set them, or clear them
// if the first step was cleared. The right button clears. The folded steps of a melodic track open
// the piano roll instead. On someone else's locked track a click is one suggestion, nothing is painted.
// A finger does the same through start() and move(), once it taps or rests (see useTouch).
// With the eraser (touch only, RackEraser) it clears every step it touches instead, on all tracks I may
// change; on a melodic track that is every note of the step. Locked tracks of others stay as they are.
export const useRackEraser = () => useState('rackEraser', () => false)

export function usePaint() {
  const { tracks, notes, setStep } = useRoom()
  const { suggests, pressStep } = useOwnership()
  const { set } = useNotes()
  const roll = useRoll()
  let paint: { trackId: string; on: boolean } | null = null

  // The pad under the pointer, found on the page (the pointer is captured by the grid while painting).
  function padAt(event: Point) {
    const pad = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-step]')
    return pad ? { element: pad, trackId: pad.dataset.track!, start: Number(pad.dataset.step) } : null
  }

  const isSet = (trackId: string, start: number) => notes.value[stepKey(trackId, start)] !== undefined

  // The first step; clear: only take steps away (right button).
  function start(at: Point, clear = false) {
    const pad = padAt(at)
    const track = tracks.value.find(t => t.id === pad?.trackId)
    if (!pad || !track) return
    if (isMelodic(track.sound)) {
      if (!clear) roll.show(track.id)
      return
    }
    if (suggests(track)) {
      if (!clear || isSet(track.id, pad.start)) pressStep(track, pad.start)
      return
    }
    paint = { trackId: track.id, on: !clear && !isSet(track.id, pad.start) }
    if (isSet(track.id, pad.start) !== paint.on) setStep(track.id, pad.start, paint.on)
  }

  function down(event: PointerEvent) {
    if (byFinger(event) || (event.button !== 0 && event.button !== 2)) return
    padAt(event)?.element.focus()
    start(event, event.button === 2)
    if (paint) (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  }

  function move(event: Point) {
    const pad = paint && padAt(event)
    if (paint && pad?.trackId === paint.trackId && isSet(pad.trackId, pad.start) !== paint.on) setStep(pad.trackId, pad.start, paint.on)
  }

  function eraseAt(at: Point) {
    const pad = padAt(at)
    const track = tracks.value.find(t => t.id === pad?.trackId)
    if (!pad || !track || suggests(track)) return
    const prefix = `${track.id}:${pad.start}:`
    for (const key of Object.keys(notes.value)) if (key.startsWith(prefix)) set(track.id, pad.start, Number(key.slice(prefix.length)), null)
  }

  // From where the finger was to where it is, in small steps: a quick wipe leaves no gaps.
  function erase(to: Point, from = to) {
    const [dx, dy] = [to.clientX - from.clientX, to.clientY - from.clientY]
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 16))
    for (let i = 1; i <= steps; i++) eraseAt({ clientX: from.clientX + (dx * i) / steps, clientY: from.clientY + (dy * i) / steps })
  }

  return { erase, start, down, move, up: () => (paint = null) }
}
