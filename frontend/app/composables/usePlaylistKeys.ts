import type { Ref } from 'vue'
import type { Clip } from '~/types/room'

// The keys of the playlist, as in FL Studio. On the focused clip: arrows move it (with all selected
// clips if it is one of them), Enter opens its pattern. Anywhere in the playlist: Delete removes
// the selection (or the focused clip), Ctrl+A selects all, Ctrl+B duplicates the selection behind
// itself, Escape lets go of it. Ctrl+C copies the selection, Ctrl+X cuts it, Ctrl+V pastes it at the
// start marker (on the same lanes, the same distances apart); pasting where it came from would hide
// the copies under the originals. P, B, D, T, E and Z choose a tool (see usePlaylistTool).
// The clipboard is mine alone.
const ARROWS: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }
const clipboard = ref<Clip[]>([])

export function usePlaylistKeys(selected: Ref<string[]>) {
  const { clips, clipBars, songStart, place, move, remove } = usePlaylist()
  const { select } = usePatterns()
  const tool = usePlaylistTool()

  return function onKey(event: KeyboardEvent) {
    const focused = clips.value[(event.target as HTMLElement).closest<HTMLElement>('[data-clip]')?.dataset.clip ?? '']
    const group = (focused && selected.value.includes(focused.id) ? selected.value : focused ? [focused.id] : [])
      .map(id => clips.value[id]).filter(clip => !!clip)
    const ctrl = event.ctrlKey || event.metaKey
    const arrow = ARROWS[event.key]
    if (arrow && group.length && !ctrl) {
      // The whole group moves, but none in front of bar 1 or above the first lane.
      if (group.some(clip => clip.lane + arrow[0] < 0 || clip.bar + arrow[1] < 0)) return event.preventDefault()
      for (const clip of group) move(clip, clip.lane + arrow[0], clip.bar + arrow[1])
    }
    else if (event.key === 'Enter' && focused) select(focused.patternId)
    else if (event.key === 'Delete' || event.key === 'Backspace') {
      const gone = selected.value.length ? selected.value : focused ? [focused.id] : []
      gone.forEach(remove)
      selected.value = []
    }
    else if (ctrl && event.key === 'a') selected.value = Object.keys(clips.value)
    else if (ctrl && event.key === 'b' && selected.value.length) {
      const chosen = selected.value.map(id => clips.value[id]).filter(clip => !!clip)
      const from = Math.min(...chosen.map(clip => clip.bar))
      const span = Math.max(...chosen.map(clip => clip.bar + clipBars(clip))) - from
      selected.value = chosen.map(clip => place(clip.patternId, clip.lane, clip.bar + span, clip.length ?? null).id)
    }
    else if (ctrl && (event.key === 'c' || event.key === 'x') && (selected.value.length || focused)) {
      const chosen = selected.value.length ? selected.value.map(id => clips.value[id]!).filter(clip => !!clip) : [focused!]
      clipboard.value = chosen.map(clip => ({ ...clip }))
      if (event.key === 'x') (chosen.forEach(clip => remove(clip.id)), (selected.value = []))
    }
    else if (ctrl && event.key === 'v' && clipboard.value.length) {
      const from = Math.min(...clipboard.value.map(clip => clip.bar))
      selected.value = clipboard.value.map(clip => place(clip.patternId, clip.lane, songStart.value + clip.bar - from, clip.length ?? null).id)
    }
    else if (event.key === 'Escape' && selected.value.length) selected.value = []
    // The tools, by their letter as in FL Studio (P, B, D, T, E, Z).
    else if (!ctrl && !event.altKey && PLAYLIST_TOOLS.some(t => t.key === event.key.toUpperCase())) tool.value = PLAYLIST_TOOLS.find(t => t.key === event.key.toUpperCase())!.id
    else return
    event.preventDefault()
  }
}
