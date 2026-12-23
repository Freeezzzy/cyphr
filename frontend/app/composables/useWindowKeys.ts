import { useEventListener } from '@vueuse/core'
import type { WindowId } from '~/composables/useWindows'

// The keys of one window (playlist, channel rack, piano roll) work while it is the active window, as
// in FL Studio: the one on top, i.e. clicked or tabbed into last. Not only while its grid has the focus,
// so T works right after clicking a tool button. They stay out of the way of controls with keys of
// their own: text fields, menus, dialogs, knobs (slider) and width handles (separator).
// The keys of the whole room (Space, L, Ctrl+Z …) come first, see useRoomKeys.
const OWN_KEYS = 'input, textarea, select, [contenteditable], dialog, [role=menu], [role=menubar], [role=slider], [role=separator]'

export function useWindowKeys(id: WindowId, handler: (event: KeyboardEvent) => void) {
  const { top } = useWindows()
  useEventListener(window, 'keydown', (event: KeyboardEvent) => {
    if (top.value !== id || event.defaultPrevented || (event.target as HTMLElement).closest(OWN_KEYS)) return
    handler(event)
  })
}
