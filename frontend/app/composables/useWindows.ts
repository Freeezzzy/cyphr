import { useLocalStorage, useMediaQuery } from '@vueuse/core'

// The windows of the room as in FL Studio: Playlist, Channel Rack and Piano Roll float over a workspace.
// Each one can be moved, resized, maximised and closed; the one clicked last lies on top. F5, F6 and F7
// (or the window buttons in the toolbar) show a window, or close it if it already is on top.
// Position and size are personal: they are kept in this browser and change nothing for the others.
// Below 1024 px there is no room for floating windows: then the top window fills the workspace.
export type WindowId = 'song' | 'rack' | 'roll'
export interface Frame { open: boolean; x: number; y: number; w: number; h: number; max: boolean }

// short: the label on a phone's tab.
export const WINDOWS: { id: WindowId; label: string; short: string; key: string }[] = [
  { id: 'song', label: 'Playlist', short: 'Playlist', key: 'F5' },
  { id: 'rack', label: 'Channel Rack', short: 'Rack', key: 'F6' },
  { id: 'roll', label: 'Piano Roll', short: 'Roll', key: 'F7' },
]
export const MIN_W = 320
export const MIN_H = 180

// The first layout, from the size of the workspace. Unlike FL, every window starts maximised, in its
// place: the playlist and the channel rack are open (the rack in front), the piano roll is closed.
// x, y, w and h are where a window goes when it is made floating (double click on its title bar):
// the playlist fills the workspace, the channel rack floats on it, the piano roll a little lower.
export function defaultFrames(width: number, height: number): Record<WindowId, Frame> {
  return {
    song: { open: true, x: 0, y: 0, w: width, h: height, max: true },
    rack: { open: true, x: 24, y: 24, w: Math.min(width - 48, 900), h: Math.min(height - 48, 440), max: true },
    roll: { open: false, x: 48, y: 56, w: width - 96, h: height - 80, max: true },
  }
}

// A drag by dx/dy: on the title bar (edges '') it moves the window, on an edge or corner ('n', 'se', …)
// it moves that edge. A window never gets smaller than MIN_W × MIN_H; the opposite edge stays put.
export function reframe(start: Frame, dx: number, dy: number, edges: string): Frame {
  if (!edges) return { ...start, x: start.x + dx, y: start.y + dy }
  const next = { ...start }
  if (edges.includes('e')) next.w = Math.max(MIN_W, start.w + dx)
  if (edges.includes('s')) next.h = Math.max(MIN_H, start.h + dy)
  if (edges.includes('w')) {
    next.w = Math.max(MIN_W, start.w - dx)
    next.x = start.x + start.w - next.w
  }
  if (edges.includes('n')) {
    next.h = Math.max(MIN_H, start.h - dy)
    next.y = start.y + start.h - next.h
  }
  return next
}

export function useWindows() {
  const frames = useLocalStorage<Record<WindowId, Frame> | null>('cyphr-windows', null, { serializer: { read: v => JSON.parse(v), write: v => JSON.stringify(v) } })
  const order = useLocalStorage<WindowId[]>('cyphr-window-order', ['song', 'rack', 'roll'])
  const floating = useMediaQuery('(min-width: 1024px)')
  // Fingers instead of a mouse, and on a screen too small for floating windows: a phone or a small tablet.
  // There the tools of a window move up into its title bar, to leave more room for the grid.
  const coarse = useMediaQuery('(pointer: coarse)')
  const compact = computed(() => coarse.value && !floating.value)
  // The sound browser on the left; below lg it opens over the windows.
  const browserOpen = useState('browserOpen', () => import.meta.client && window.innerWidth >= 1024)
  // The chat and the comments on the right (see useChatPanel); closed at first, so the grid keeps its room.
  const chatOpen = useState('chatOpen', () => false)
  // The pattern picker on the left inside the playlist window, as in FL Studio.
  const pickerOpen = useLocalStorage('cyphr-picker', !import.meta.client || window.innerWidth >= 1024 || !window.matchMedia('(pointer: coarse)').matches)
  // The size of the workspace, measured by RoomWorkspace.
  const area = useState('workspaceSize', () => ({ width: 0, height: 0 }))

  // The window on top among the open ones. Below 1024 px it is the only one shown, so one is always open.
  const top = computed(() => [...order.value].reverse().find(id => frames.value?.[id].open) ?? 'rack')

  function set(id: WindowId, changes: Partial<Frame>) {
    if (frames.value) frames.value = { ...frames.value, [id]: { ...frames.value[id], ...changes } }
  }

  function front(id: WindowId) {
    if (order.value.at(-1) !== id) order.value = [...order.value.filter(other => other !== id), id]
  }

  function show(id: WindowId) {
    set(id, { open: true })
    front(id)
  }

  return {
    frames,
    order,
    floating,
    coarse,
    compact,
    browserOpen,
    chatOpen,
    pickerOpen,
    area,
    top,
    set,
    front,
    show,
    close: (id: WindowId) => set(id, { open: false }),
    // As FL's F5/F6/F7: a window on top closes, any other comes (back) to the front.
    toggle(id: WindowId) {
      if (frames.value?.[id].open && top.value === id && floating.value) set(id, { open: false })
      else show(id)
    },
    // "Fenster anordnen": back to the first layout.
    arrange() {
      frames.value = defaultFrames(area.value.width, area.value.height)
      order.value = ['song', 'rack', 'roll']
    },
  }
}
