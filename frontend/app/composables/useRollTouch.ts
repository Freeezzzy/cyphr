import { type RollNote, rollId, type useRollEditor } from './useRollEditor'

// Fingers in the piano roll (see useTouch for how a tap, a swipe and a resting finger differ):
// - a tap on empty space places a note, on a note selects it (with the select tool one more);
// - a resting finger picks the note up and moves it; on empty space it draws a selection;
// - selected notes have a grip behind their right end: it changes the length without resting first;
// - brush, delete, mute and select work right away with one finger, then two fingers scroll;
// - two fingers zoom and scroll.
// On someone else's locked track a tap suggests, as a click does.
type Cell = { step: number; pitch: number }
export const GRIP = 24 // px the grip reaches behind the note

export function useRollTouch(
  canvas: () => HTMLElement | undefined,
  editor: ReturnType<typeof useRollEditor>,
  cellAt: (at: Point) => { cell: Cell; note?: RollNote },
  zoom: ReturnType<typeof useZoom>,
  locked: () => boolean,
) {
  const { selected, shown } = editor
  const tool = useRollTool()
  const LEFT = { button: 0 }
  // The grip lies behind the note, so the finger is some steps further right than the end it holds.
  let ahead = 0
  const move = (at: Point) => {
    const { cell } = cellAt(at)
    editor.over({ ...cell, step: cell.step - ahead })
  }

  // The selected note whose grip is under the finger.
  function gripAt(at: Point) {
    const x = at.clientX - canvas()!.getBoundingClientRect().left
    const { cell } = cellAt(at)
    return locked() ? undefined : shown.value.find((n) => {
      const end = (n.start + n.length) * zoom.width.value
      return n.pitch === cell.pitch && selected.value.has(rollId(n)) && x > end - Math.min(8, zoom.width.value / 3) && x < end + GRIP
    })
  }

  function tap(at: Point) {
    const { cell, note } = cellAt(at)
    if (tool.value === 'zoom') return zoom.zoomAt(at, 1.5, canvas()!)
    if (!locked() && (tool.value === 'select' || (note && tool.value !== 'delete' && tool.value !== 'mute'))) {
      const id = note && rollId(note)
      const others = tool.value === 'select' && id ? [...selected.value].filter(other => other !== id) : []
      selected.value = new Set(id && !selected.value.has(id) ? [...others, id] : others)
      return
    }
    editor.down(LEFT, cell, false)
    editor.up()
  }

  useTouch(canvas, {
    tap,
    direct: at => !!gripAt(at) || (!locked() && !['draw', 'zoom'].includes(tool.value)),
    hold(at) {
      const { cell, note } = cellAt(at)
      const grip = gripAt(at)
      const last = grip ? grip.start + grip.length - 1 : cell.step
      ahead = cell.step - last
      if (grip) return editor.down(LEFT, { step: last, pitch: grip.pitch }, true)
      const free = tool.value === 'draw' || tool.value === 'zoom'
      editor.down({ ...LEFT, ctrlKey: locked() || (free && !note) }, cell, false)
    },
    move,
    drop: editor.up,
    pinch: zoom.pinch,
  })
}
