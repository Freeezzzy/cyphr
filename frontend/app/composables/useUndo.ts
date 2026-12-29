import type { Clip } from '~/types/room'
import type { NoteValue } from './useNotes'

// Undo and redo of my own changes, as in Figma or Google Docs: Ctrl+Z takes back only what I did,
// never the work of the others. What counts: notes (channel rack and piano roll) and clips (playlist).
// Each change remembers how it was before and after. One gesture is one step: everything changed while
// the mouse button is held (painting, dragging), or in one go by a key (Ctrl+B, Delete).
// If someone else changed the same note or clip since, or I may no longer edit it, that change is
// skipped and a hint says so: undoing never overwrites someone else.
type NoteChange = { kind: 'note'; patternId: string; trackId: string; start: number; pitch: number; before: NoteValue | null; after: NoteValue | null }
type ClipChange = { kind: 'clip'; id: string; before: Clip | null; after: Clip | null }
export type Change = NoteChange | ClipChange
type Step = Change[]

const LIMIT = 100
// The step that is still collecting changes; closed when the mouse button is let go, or right after a key.
let open: Step | null = null
let pointerDown = false
// True while undo or redo apply a step, so that these changes are not recorded again.
let replaying = false
let listening = false
let noticeTimer: ReturnType<typeof setTimeout> | undefined

const target = (change: Change) => change.kind === 'note' ? `${change.patternId}:${change.trackId}:${change.start}:${change.pitch}` : change.id

export function useUndo() {
  const past = useState<Step[]>('undoPast', () => [])
  const future = useState<Step[]>('undoFuture', () => [])
  const notice = useState('undoNotice', () => '')

  if (import.meta.client && !listening) {
    listening = true
    const close = () => ((pointerDown = false), (open = null))
    window.addEventListener('pointerdown', () => ((pointerDown = true), (open = null)), true)
    window.addEventListener('pointerup', close, true)
    window.addEventListener('pointercancel', close, true)
    window.addEventListener('blur', close)
  }

  function record(change: Change) {
    if (replaying) return
    if (!open) {
      open = []
      past.value = [...past.value.slice(1 - LIMIT), open]
      future.value = []
      if (!pointerDown) queueMicrotask(() => (open = null))
    }
    // The same note or clip twice in one gesture (dragged back and forth): keep its first "before".
    const earlier = open.find(c => target(c) === target(change))
    if (earlier) earlier.after = change.after as never
    else open.push(change)
  }

  // After restoring a version: the steps belong to a beat that is gone.
  const clear = () => ((past.value = []), (future.value = []))

  return { past, future, notice, record, clear }
}

// Applying undo and redo. Separate from useUndo, because useNotes and usePlaylist record through
// useUndo, while these need useNotes and usePlaylist.
export function useUndoActions() {
  const { past, future, notice } = useUndo()
  const notes = useNotes()
  const playlist = usePlaylist()
  const patterns = usePatterns()
  const { tracks } = useRoom()
  const { user } = useAuth()

  const sameNote = (a: NoteValue | null | undefined, b: NoteValue | null) => (!a && !b) || (!!a && !!b && a.length === b.length && a.velocity === b.velocity && !!a.muted === !!b.muted)
  const fields = (c: Clip | null | undefined) => c ? [c.patternId, c.lane, c.bar, c.length ?? null, !!c.muted].join('|') : ''
  const sameClip = (a: Clip | null | undefined, b: Clip | null) => fields(a) === fields(b)

  // Is it still as I left it, and may I still change it?
  function fits(change: Change, now: 'before' | 'after') {
    const patternId = change.kind === 'note' ? change.patternId : (change.before ?? change.after)!.patternId
    if (!patterns.patterns.value.some(p => p.id === patternId)) return false
    if (change.kind === 'clip') return sameClip(playlist.clips.value[change.id], change[now])
    const track = tracks.value.find(t => t.id === change.trackId)
    const locked = !!track?.ownerId && track.ownerId !== user.value?.id && patterns.cellOf(patternId, change.trackId).locked
    return !!track && !locked && sameNote(notes.all.value[noteKey(patternId, change.trackId, change.start, change.pitch)], change[now])
  }

  function apply(change: Change, to: 'before' | 'after') {
    if (change.kind === 'note') return notes.set(change.trackId, change.start, change.pitch, change[to], change.patternId)
    const clip = change[to]
    if (clip) playlist.restore(clip)
    else playlist.remove(change.id)
  }

  // Undo: from "after" back to "before", newest change first. Redo: the other way round.
  function replay(from: Ref<Step[]>, to: Ref<Step[]>, back: boolean) {
    const step = from.value.at(-1)
    if (!step) return
    from.value = from.value.slice(0, -1)
    to.value = [...to.value, step]
    replaying = true
    let skipped = 0
    for (const change of back ? [...step].reverse() : step) {
      if (fits(change, back ? 'after' : 'before')) apply(change, back ? 'before' : 'after')
      else skipped++
    }
    replaying = false
    // Notes of another pattern: show that pattern, so the change can be seen.
    const note = step.find(change => change.kind === 'note')
    if (note && note.patternId !== patterns.current.value) patterns.select(note.patternId)
    notice.value = skipped ? `${skipped === step.length ? 'Nichts' : 'Nicht alles'} ${back ? 'rückgängig gemacht' : 'wiederhergestellt'}: jemand anderes hat es inzwischen geändert.` : ''
    clearTimeout(noticeTimer)
    noticeTimer = setTimeout(() => (notice.value = ''), 4000)
  }

  return {
    canUndo: computed(() => past.value.length > 0),
    canRedo: computed(() => future.value.length > 0),
    undo: () => replay(past, future, true),
    redo: () => replay(future, past, false),
  }
}
