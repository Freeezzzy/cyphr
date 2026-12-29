import type { Target } from '~/types/room'

// The panel on the right: the chat, or the comments – all of them, or only those of one place
// (a track, a pattern or a clip), where a new one can be written.
export function useChatPanel() {
  const { chatOpen: open, floating, show } = useWindows()
  const tab = useState<'chat' | 'comments'>('chatTab', () => 'chat')
  const place = useState<Target | null>('commentPlace', () => null)
  const { select } = usePatterns()
  const { selected } = useTrackMenu()

  // From a comment to what it hangs on: opens the window, scrolls there and frames it for a moment.
  async function goTo(target: Target) {
    // Below lg the panel covers the windows.
    if (!floating.value) open.value = false
    show(target.kind === 'clip' ? 'song' : 'rack')
    if (target.kind === 'pattern') return select(target.id)
    if (target.kind === 'track') selected.value = target.id
    await nextTick()
    const element = document.querySelector<HTMLElement>(`[data-place="${target.kind}:${CSS.escape(target.id)}"]`)
    element?.focus({ preventScroll: true })
    element?.scrollIntoView({ block: 'center', inline: 'center' })
    const frame = { outline: '2px solid var(--text)', outlineOffset: '2px' }
    element?.animate([frame, frame], 1500)
  }

  return {
    open,
    tab,
    place,
    goTo,
    openPlace(target: Target) {
      place.value = target
      tab.value = 'comments'
      open.value = true
    },
  }
}
