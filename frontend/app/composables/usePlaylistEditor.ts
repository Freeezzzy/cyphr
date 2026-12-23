import type { Clip } from '~/types/room'

// The mouse and keys in the playlist, as in FL Studio:
// - which tool I hold decides what the left button does (usePlaylistTool): the pen (draw) as below,
//   the brush paints the pattern again and again, delete removes, mute silences, select selects
// - left click on an empty spot places the pattern I work on; dragging on moves the new clip
// - drag a clip to move it (with all selected clips); with Shift a copy is moved instead
// - drag the right edge of a clip to make it longer (the pattern repeats) or shorter (it is cut)
// - right click or right drag removes every clip it touches
// - Ctrl + drag selects the clips in the rectangle; Ctrl+A all, Ctrl+B duplicates them behind
//   themselves, Delete removes them, Escape lets go of them
// - a click on a clip (without dragging) opens its pattern; a long press on a touch screen removes it
// While dragging only my screen changes; the result is sent on letting go.
const LONG_PRESS = 600

type Drag =
  | { kind: 'move'; ids: string[]; copy: boolean; placed: boolean; x: number; y: number; dBar: number; dLane: number; moved: boolean }
  | { kind: 'resize'; clip: Clip; x: number; length: number }
  | { kind: 'select'; from: { bar: number; lane: number }; to: { bar: number; lane: number } }
  | { kind: 'erase' }
  | { kind: 'paint'; patternId: string; lane: number; next: number; length: number }
  | { kind: 'mute'; muted: boolean; done: string[] }

export function usePlaylistEditor(bar: () => number, lane: () => number) {
  const { clips, clipBars, barsOf, place, move, resize, remove, setMuted } = usePlaylist()
  const tool = usePlaylistTool()
  const { current, select } = usePatterns()
  const drag = ref<Drag | null>(null)
  const selected = ref<string[]>([])
  let canvas: HTMLElement | null = null
  let pressTimer: ReturnType<typeof setTimeout> | undefined

  const cellAt = (event: PointerEvent) => {
    const box = canvas!.getBoundingClientRect()
    return { bar: (event.clientX - box.left) / bar(), lane: (event.clientY - box.top) / lane() }
  }
  const clipAt = (event: PointerEvent) =>
    document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-clip]')?.dataset.clip

  // Where a clip is drawn right now: moved along while dragged, longer or shorter while resized.
  function shown(clip: Clip) {
    const d = drag.value
    if (d?.kind === 'move' && !d.copy && d.ids.includes(clip.id)) return { lane: clip.lane + d.dLane, bar: clip.bar + d.dBar, length: clipBars(clip) }
    if (d?.kind === 'resize' && d.clip.id === clip.id) return { lane: clip.lane, bar: clip.bar, length: d.length }
    return { lane: clip.lane, bar: clip.bar, length: clipBars(clip) }
  }

  // The copies dragged with Shift, drawn where they would land.
  const ghosts = computed(() => {
    const d = drag.value
    if (d?.kind !== 'move' || !d.copy || !d.moved) return []
    return d.ids.map(id => clips.value[id]).filter(clip => !!clip).map(clip => ({ ...clip, lane: clip.lane + d.dLane, bar: clip.bar + d.dBar, length: clipBars(clip) }))
  })

  // The selection rectangle in bars and lanes, while Ctrl is held and dragged.
  const area = computed(() => {
    const d = drag.value
    if (d?.kind !== 'select') return null
    return { bar: Math.min(d.from.bar, d.to.bar), lane: Math.min(d.from.lane, d.to.lane), bars: Math.abs(d.to.bar - d.from.bar), lanes: Math.abs(d.to.lane - d.from.lane) }
  })

  function down(event: PointerEvent) {
    canvas = event.currentTarget as HTMLElement
    const target = event.target as HTMLElement
    const id = target.closest<HTMLElement>('[data-clip]')?.dataset.clip
    const clip = id ? clips.value[id] : undefined
    if (event.button !== 0 && event.button !== 2) return
    canvas.setPointerCapture(event.pointerId)
    if (event.button === 2 || tool.value === 'delete') {
      drag.value = { kind: 'erase' }
      if (clip) remove(clip.id)
      return
    }
    if (tool.value === 'mute') {
      drag.value = { kind: 'mute', muted: !clip?.muted, done: [] }
      return over(event)
    }
    if (tool.value === 'paint' && !clip && current.value) {
      const at = cellAt(event)
      const length = barsOf(current.value)
      const first = place(current.value, Math.floor(at.lane), Math.floor(at.bar))
      drag.value = { kind: 'paint', patternId: current.value, lane: first.lane, next: first.bar + length, length }
      return
    }
    if (event.ctrlKey || event.metaKey || (tool.value === 'select' && !clip)) {
      const at = cellAt(event)
      drag.value = { kind: 'select', from: at, to: at }
      return
    }
    if (clip && target.closest('[data-edge]')) {
      drag.value = { kind: 'resize', clip, x: event.clientX, length: clipBars(clip) }
      return
    }
    let start = clip
    if (!start) {
      if (!current.value) return
      const at = cellAt(event)
      start = place(current.value, Math.floor(at.lane), Math.floor(at.bar))
    }
    if (!selected.value.includes(start.id)) selected.value = []
    const ids = selected.value.length ? selected.value : [start.id]
    drag.value = { kind: 'move', ids, copy: event.shiftKey && !!clip, placed: !clip, x: event.clientX, y: event.clientY, dBar: 0, dLane: 0, moved: false }
    if (clip && event.pointerType === 'touch') {
      pressTimer = setTimeout(() => {
        if (drag.value?.kind === 'move' && !drag.value.moved) (remove(clip.id), (drag.value = null))
      }, LONG_PRESS)
    }
  }

  function over(event: PointerEvent) {
    const d = drag.value
    if (!d) return
    if (d.kind === 'erase') {
      const id = clipAt(event)
      if (id) remove(id)
    }
    else if (d.kind === 'mute') {
      // Every clip passed over gets the state the first one got, once.
      const clip = clips.value[clipAt(event) ?? '']
      if (!clip || d.done.includes(clip.id)) return
      if (!!clip.muted !== d.muted) setMuted(clip, d.muted)
      drag.value = { ...d, done: [...d.done, clip.id] }
    }
    else if (d.kind === 'paint') {
      // The pattern again right behind the last one, for as far as the mouse goes along the lane.
      let next = d.next
      while (cellAt(event).bar >= next) next = place(d.patternId, d.lane, next).bar + d.length
      if (next !== d.next) drag.value = { ...d, next }
    }
    else if (d.kind === 'select') drag.value = { ...d, to: cellAt(event) }
    else if (d.kind === 'resize') drag.value = { ...d, length: Math.max(1, clipBars(d.clip) + Math.round((event.clientX - d.x) / bar())) }
    else {
      // The whole group moves, but no clip goes in front of bar 1 or above the first lane.
      const group = d.ids.map(id => clips.value[id]).filter(clip => !!clip)
      const dBar = Math.max(-Math.min(...group.map(clip => clip.bar)), Math.round((event.clientX - d.x) / bar()))
      const dLane = Math.max(-Math.min(...group.map(clip => clip.lane)), Math.round((event.clientY - d.y) / lane()))
      if (dBar === d.dBar && dLane === d.dLane) return
      clearTimeout(pressTimer)
      drag.value = { ...d, dBar, dLane, moved: true }
    }
  }

  function up() {
    clearTimeout(pressTimer)
    const d = drag.value
    const a = area.value
    drag.value = null
    if (d?.kind === 'resize' && d.length !== clipBars(d.clip)) resize(d.clip, d.length)
    else if (d?.kind === 'select' && a) {
      selected.value = Object.values(clips.value).filter((clip) => {
        const s = shown(clip)
        return s.bar < a.bar + a.bars && s.bar + s.length > a.bar && s.lane < a.lane + a.lanes && s.lane + 1 > a.lane
      }).map(clip => clip.id)
    }
    else if (d?.kind === 'move') {
      const group = d.ids.map(id => clips.value[id]).filter(clip => !!clip)
      if (d.moved) for (const clip of group) d.copy ? place(clip.patternId, clip.lane + d.dLane, clip.bar + d.dBar, clip.length ?? null) : move(clip, clip.lane + d.dLane, clip.bar + d.dBar)
      else if (!d.placed && !d.copy && group[0]) select(group[0].patternId)
    }
  }

  return { drag, selected, shown, ghosts, area, down, over, up }
}
