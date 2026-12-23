import type { Track } from '~/types/room'
import { HIGHEST_PITCH, LOWEST_PITCH, type RollNote, rollId, type useRollEditor } from './useRollEditor'

// The keyboard in the piano roll, as in FL Studio:
// Ctrl+A selects all, Ctrl+C copies (the selection, or all), Ctrl+X cuts the selection, Ctrl+V pastes at the same place,
// Ctrl+B duplicates the selection right behind it, Delete removes it, Escape clears it.
// With a selection, ↑/↓ transpose by a semitone (with Ctrl by an octave) and ←/→ move by a step.
// Without one, the arrows move a cursor and Enter sets or clears the note under it (Space plays, see useRoomKeys):
// FL has no such cursor, it is there so the roll also works without a mouse.
// P, B, D, T, E and Z choose a tool (see useRollTool).
// The clipboard is mine alone and survives switching tracks and patterns.
const clipboard = ref<RollNote[]>([])

export function useRollKeys(track: Ref<Track | undefined>, editor: ReturnType<typeof useRollEditor>) {
  const { list, selected, replace, noteAt, lastLength } = editor
  const { suggests, pressStep } = useOwnership()
  const cursor = ref({ step: 0, pitch: DEFAULT_PITCH })
  const tool = useRollTool()

  const chosen = () => list.value.filter(n => selected.value.has(rollId(n)))
  const fits = (notes: RollNote[]) => notes.every(n => n.start >= 0 && n.start + n.length <= (track.value?.steps ?? 0) && n.pitch >= LOWEST_PITCH && n.pitch <= HIGHEST_PITCH)

  // Moves the selection; nothing happens if a note would leave the track or the keyboard.
  function shift(steps: number, pitches: number) {
    const before = chosen()
    const after = before.map(n => ({ ...n, start: n.start + steps, pitch: n.pitch + pitches }))
    if (!fits(after)) return
    replace(before, after)
    selected.value = new Set(after.map(rollId))
  }

  function put(notes: RollNote[]) {
    if (!notes.length || !fits(notes)) return
    replace([], notes)
    selected.value = new Set(notes.map(rollId))
  }

  function toggle() {
    const t = track.value
    if (!t) return
    const note = noteAt(cursor.value)
    if (suggests(t)) return pressStep(t, note?.start ?? cursor.value.step, cursor.value.pitch)
    if (note) return replace([note], [])
    const length = Math.min(lastLength.value, t.steps - cursor.value.step)
    replace([], [{ ...cursor.value, start: cursor.value.step, length, velocity: DEFAULT_VELOCITY }])
  }

  function onKeydown(event: KeyboardEvent) {
    const ctrl = event.ctrlKey || event.metaKey
    const key = event.key.toLowerCase()
    const mine = track.value && !suggests(track.value)
    if (ctrl && key === 'a') selected.value = new Set(list.value.map(rollId))
    else if (ctrl && key === 'c') clipboard.value = chosen().length ? chosen() : [...list.value]
    else if (ctrl && key === 'x' && mine && selected.value.size) {
      clipboard.value = chosen()
      replace(chosen(), [])
      selected.value = new Set()
    }
    else if (ctrl && key === 'v' && mine) put(clipboard.value)
    else if (ctrl && key === 'b' && mine) {
      const notes = chosen()
      const by = Math.max(...notes.map(n => n.start + n.length)) - Math.min(...notes.map(n => n.start))
      put(notes.map(n => ({ ...n, start: n.start + by })))
    }
    else if ((key === 'delete' || key === 'backspace') && mine) {
      replace(chosen(), [])
      selected.value = new Set()
    }
    else if (key === 'escape') selected.value = new Set()
    else if (key.startsWith('arrow') && selected.value.size && mine) {
      const octave = ctrl ? 12 : 1
      if (key === 'arrowup') shift(0, octave)
      else if (key === 'arrowdown') shift(0, -octave)
      else shift(key === 'arrowleft' ? -1 : 1, 0)
    }
    else if (key.startsWith('arrow')) {
      const { step, pitch } = cursor.value
      const steps = track.value?.steps ?? 1
      if (key === 'arrowup') cursor.value = { step, pitch: Math.min(HIGHEST_PITCH, pitch + 1) }
      else if (key === 'arrowdown') cursor.value = { step, pitch: Math.max(LOWEST_PITCH, pitch - 1) }
      else cursor.value = { step: Math.min(steps - 1, Math.max(0, step + (key === 'arrowleft' ? -1 : 1))), pitch }
    }
    else if (key === 'enter') toggle()
    else if (!ctrl && !event.altKey && ROLL_TOOLS.some(t => t.key === event.key.toUpperCase())) tool.value = ROLL_TOOLS.find(t => t.key === event.key.toUpperCase())!.id
    else return
    event.preventDefault()
  }

  return { cursor, onKeydown }
}
