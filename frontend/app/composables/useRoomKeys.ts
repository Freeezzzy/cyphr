import { useEventListener } from '@vueuse/core'
import type { WindowId } from '~/composables/useWindows'

// The keys that work everywhere in the room, as in FL Studio (the list for the help is in utils/shortcuts.ts):
// Space plays or stops (for me), L switches PAT/SONG, F4 makes a new empty pattern, + and − on the
// number pad choose the next or previous pattern, F5/F6/F7 toggle
// the windows, Alt+F8 the sound browser, Alt+F9 the chat, Ctrl+Z undoes my last step, Ctrl+Shift+Z or Ctrl+Y redoes it.
// In text fields the keys keep their usual meaning there. Space always plays, as in FL, even with a pad
// or note in focus; with the keyboard those are set with Enter.
const WINDOW_KEYS: Record<string, WindowId> = { F5: 'song', F6: 'rack', F7: 'roll' }

export function useRoomKeys() {
  const { toggle: toggleWindow, browserOpen, chatOpen } = useWindows()
  const { mode, toggle: togglePlay, setMode } = useTransport()
  const { global } = useTogether()
  const { create } = usePatternActions()
  const { patterns, current, select } = usePatterns()
  // The next (1) or previous (-1) pattern in the list; at the ends it stays.
  function step(by: number) {
    const at = patterns.value.findIndex(p => p.id === current.value)
    const next = patterns.value[Math.min(patterns.value.length - 1, Math.max(0, at + by))]
    if (next) select(next.id)
  }
  const { undo, redo } = useUndoActions()
  let spaceDown = false

  useEventListener(window, 'keydown', (event: KeyboardEvent) => {
    const target = event.target as HTMLElement
    if (target.closest('input, textarea, select, [contenteditable]')) return
    const ctrl = event.ctrlKey || event.metaKey
    const plain = !ctrl && !event.altKey
    const key = event.key.toLowerCase()
    if (key === 'f8' && event.altKey) browserOpen.value = !browserOpen.value
    else if (key === 'f9' && event.altKey) chatOpen.value = !chatOpen.value
    else if (WINDOW_KEYS[event.key] && plain) toggleWindow(WINDOW_KEYS[event.key]!)
    else if (key === 'f4' && plain) create()
    else if ((event.code === 'NumpadAdd' || event.code === 'NumpadSubtract') && plain) step(event.code === 'NumpadAdd' ? 1 : -1)
    else if (ctrl && !event.altKey && ((key === 'z' && event.shiftKey) || key === 'y')) redo()
    else if (ctrl && !event.altKey && key === 'z') undo()
    // While everyone plays, Space and L do nothing: stopping for everyone is a button, on purpose.
    else if (key === ' ' && plain && !target.closest('dialog, [role=menu], [role=menubar]')) {
      spaceDown = true
      if (!event.repeat && !global.value) togglePlay()
    }
    else if (key === 'l' && plain && !event.shiftKey && !global.value) setMode(mode.value === 'song' ? 'pattern' : 'song')
    else return
    event.preventDefault()
    event.stopPropagation()
  }, true)

  // A focused button would also react to Space when it is let go; that is kept from it.
  useEventListener(window, 'keyup', (event: KeyboardEvent) => {
    if (event.key !== ' ' || !spaceDown) return
    spaceDown = false
    event.preventDefault()
  }, true)
}
