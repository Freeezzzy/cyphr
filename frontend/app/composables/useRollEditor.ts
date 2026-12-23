import type { Track } from '~/types/room'

// Editing notes in the piano roll with the mouse, as in FL Studio:
// - left click on empty space places a note (as long as the last one touched) and keeps it in hand;
// - dragging a note moves it, dragging its right end changes its length; Shift + drag copies;
// - a note that is part of the selection takes the whole selection with it;
// - right click or right drag deletes; Ctrl + drag draws a selection.
// The other tools (useRollTool, as in FL): paint (B) sets notes one after another while dragging,
// delete (D) deletes with the left button, mute (T) mutes or unmutes the notes it touches, select (E)
// selects. The zoom tool is handled by the piano roll itself.
// While dragging, only my screen changes; the result is sent once, on letting go.
// On someone else's locked track a click only suggests (see useOwnership), nothing is dragged.
export type RollNote = { start: number; pitch: number; length: number; velocity: number; muted?: boolean }
type Cell = { step: number; pitch: number }
type Drag =
  | { mode: 'move'; from: Cell; notes: RollNote[]; copy: boolean; steps: number; pitches: number }
  | { mode: 'resize'; from: Cell; notes: RollNote[]; by: number }
  | { mode: 'select'; from: Cell; to: Cell }
  | { mode: 'erase' }
  | { mode: 'paint'; next: number; length: number }
  | { mode: 'mute'; muted: boolean; done: Set<string> }

export const LOWEST_PITCH = 36
export const HIGHEST_PITCH = 96
export const rollId = (note: { start: number; pitch: number }) => `${note.start}:${note.pitch}`

export function useRollEditor(track: Ref<Track | undefined>) {
  const { notes } = useRoom()
  const { set } = useNotes()
  const { suggests, pressStep } = useOwnership()
  const { audition } = useTransport()
  const tool = useRollTool()
  const space = useRollSpace(track)
  const selected = ref(new Set<string>())
  // A new note is as long as the note last placed, moved or resized.
  const lastLength = ref(1)
  const drag = ref<Drag | null>(null)

  // The notes of the track on screen.
  const list = computed<RollNote[]>(() => {
    const prefix = `${track.value?.id}:`
    return Object.entries(notes.value).filter(([key]) => key.startsWith(prefix)).map(([key, value]) => {
      const [, start, pitch] = key.split(':')
      return { start: Number(start), pitch: Number(pitch), ...value }
    })
  })

  const noteAt = (cell: Cell) => list.value.find(n => n.pitch === cell.pitch && n.start <= cell.step && cell.step < n.start + n.length)
  // How far notes may go: one bar behind the end of the track, which then grows (useRollSpace).
  const steps = space.limit

  function moved(d: Extract<Drag, { mode: 'move' | 'resize' }>, n: RollNote): RollNote {
    return d.mode === 'move' ? { ...n, start: n.start + d.steps, pitch: n.pitch + d.pitches } : { ...n, length: n.length + d.by }
  }

  // What is drawn: the notes, with the drag in hand applied.
  const shown = computed(() => {
    const d = drag.value
    if (d?.mode !== 'move' && d?.mode !== 'resize') return list.value
    const inHand = new Set(d.notes.map(rollId))
    const rest = d.mode === 'move' && d.copy ? list.value : list.value.filter(n => !inHand.has(rollId(n)))
    return [...rest, ...d.notes.map(n => moved(d, n))]
  })

  // The notes in hand: the whole selection if the note belongs to it, else the note alone.
  function inHand(note: RollNote) {
    if (!selected.value.has(rollId(note))) {
      selected.value = new Set()
      return [note]
    }
    return list.value.filter(n => selected.value.has(rollId(n)))
  }

  function down(event: Omit<Press, keyof Point>, cell: Cell, nearEnd: boolean) {
    const t = track.value
    if (!t) return
    const note = noteAt(cell)
    if (event.button === 0 && (event.ctrlKey || event.metaKey || tool.value === 'select')) {
      drag.value = { mode: 'select', from: cell, to: cell }
      return
    }
    // On someone else's locked track only the pen suggests; the other tools do nothing there.
    if (suggests(t)) return tool.value === 'draw' && event.button === 0 && pressStep(t, note?.start ?? cell.step, cell.pitch)
    if (event.button === 2 || (event.button === 0 && tool.value === 'delete')) {
      drag.value = { mode: 'erase' }
      return erase(cell)
    }
    if (event.button !== 0) return
    if (tool.value === 'mute') {
      drag.value = { mode: 'mute', muted: !note?.muted, done: new Set() }
      return mute(cell)
    }
    if (note) {
      lastLength.value = note.length
      drag.value = nearEnd
        ? { mode: 'resize', from: cell, notes: inHand(note), by: 0 }
        : { mode: 'move', from: cell, notes: inHand(note), copy: !!event.shiftKey, steps: 0, pitches: 0 }
      if (!nearEnd) audition(t.sound, note.pitch)
      return
    }
    // A new note, kept in hand so it can be dragged into place right away.
    selected.value = new Set()
    const length = Math.min(lastLength.value, steps() - cell.step)
    const placed = { start: cell.step, pitch: cell.pitch, length, velocity: DEFAULT_VELOCITY }
    space.grow(placed.start + length)
    set(t.id, placed.start, placed.pitch, { length, velocity: placed.velocity })
    audition(t.sound, placed.pitch)
    drag.value = tool.value === 'paint'
      ? { mode: 'paint', next: placed.start + length, length }
      : { mode: 'move', from: cell, notes: [placed], copy: false, steps: 0, pitches: 0 }
  }

  function over(cell: Cell) {
    const d = drag.value
    if (!d) return
    if (d.mode === 'erase') return erase(cell)
    if (d.mode === 'mute') return mute(cell)
    if (d.mode === 'paint') return paint(d, cell)
    if (d.mode === 'select') {
      drag.value = { ...d, to: cell }
      return
    }
    // The notes in hand stay inside the track and the keyboard.
    const first = Math.min(...d.notes.map(n => n.start))
    const end = Math.max(...d.notes.map(n => n.start + n.length))
    if (d.mode === 'resize') {
      const shortest = Math.min(...d.notes.map(n => n.length))
      const room = Math.min(...d.notes.map(n => steps() - n.start - n.length))
      drag.value = { ...d, by: clamp(cell.step - d.from.step, 1 - shortest, room) }
      return
    }
    const low = Math.min(...d.notes.map(n => n.pitch))
    const high = Math.max(...d.notes.map(n => n.pitch))
    const pitches = clamp(cell.pitch - d.from.pitch, LOWEST_PITCH - low, HIGHEST_PITCH - high)
    if (pitches !== d.pitches && track.value) audition(track.value.sound, d.notes[0]!.pitch + pitches)
    drag.value = { ...d, steps: clamp(cell.step - d.from.step, -first, steps() - end), pitches }
  }

  function up() {
    const d = drag.value
    drag.value = null
    if (!d || d.mode === 'erase' || d.mode === 'mute' || d.mode === 'paint') return
    if (d.mode === 'select') return selectArea(d.from, d.to)
    // A click without moving changes nothing (a new note is already set).
    if (d.mode === 'resize' ? !d.by : !d.steps && !d.pitches) return
    const after = d.notes.map(n => moved(d, n))
    if (d.mode === 'resize' && d.by) lastLength.value = after[0]!.length
    replace(d.mode === 'move' && d.copy ? [] : d.notes, after)
    // Moved or copied notes stay selected, so they can be moved on together.
    if (d.notes.length > 1 || selected.value.size) selected.value = new Set(after.map(rollId))
  }

  function erase(cell: Cell) {
    const note = noteAt(cell)
    if (note) replace([note], [])
  }

  // Every note the mouse touches gets the state of the first one, once (no flicker back and forth).
  function mute(cell: Cell) {
    const d = drag.value
    const note = noteAt(cell)
    if (d?.mode !== 'mute' || !note || d.done.has(rollId(note))) return
    d.done.add(rollId(note))
    if (!!note.muted !== d.muted) replace([], [{ ...note, muted: d.muted }])
  }

  // The brush: as long as the mouse is past the end of the last painted note, the next one follows it,
  // on the pitch under the mouse. Nothing beyond the end of the track.
  function paint(d: Extract<Drag, { mode: 'paint' }>, cell: Cell) {
    while (cell.step >= d.next && d.next + d.length <= steps() && track.value) {
      space.grow(d.next + d.length)
      set(track.value.id, d.next, cell.pitch, { length: d.length, velocity: DEFAULT_VELOCITY })
      d.next += d.length
    }
  }

  // Takes the notes away, then sets the new ones: a note moved onto the place of another one in hand stays.
  function replace(away: RollNote[], put: RollNote[]) {
    const t = track.value
    if (!t) return
    space.grow(Math.max(0, ...put.map(n => n.start + n.length)))
    const kept = new Set(put.map(rollId))
    for (const n of away) if (!kept.has(rollId(n))) set(t.id, n.start, n.pitch, null)
    for (const n of put) set(t.id, n.start, n.pitch, { length: n.length, velocity: n.velocity, muted: n.muted })
  }

  function selectArea(a: Cell, b: Cell) {
    const [s0, s1] = [Math.min(a.step, b.step), Math.max(a.step, b.step)]
    const [p0, p1] = [Math.min(a.pitch, b.pitch), Math.max(a.pitch, b.pitch)]
    selected.value = new Set(list.value.filter(n => n.pitch >= p0 && n.pitch <= p1 && n.start <= s1 && n.start + n.length > s0).map(rollId))
  }

  return { list, shown, selected, drag, lastLength, limit: steps, noteAt, down, over, up, replace }
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}
