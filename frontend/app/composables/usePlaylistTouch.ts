import type { usePlaylistEditor } from './usePlaylistEditor'

// Fingers in the playlist, the same as in the piano roll (useRollTouch): a tap places the pattern or
// selects a clip, a resting finger moves a clip or draws a selection, the grip of a selected clip
// changes its length, the other tools work right away with one finger, two fingers zoom and scroll.
export function usePlaylistTouch(grid: () => HTMLElement | undefined, editor: ReturnType<typeof usePlaylistEditor>, zoom: ReturnType<typeof useZoom>) {
  const { selected } = editor
  const tool = usePlaylistTool()
  const onGrip = (at: Point) => !!document.elementFromPoint(at.clientX, at.clientY)?.closest('[data-grip]')
  const begin = (at: Point, ctrlKey = false) => editor.begin({ clientX: at.clientX, clientY: at.clientY, button: 0, ctrlKey }, grid()!)

  function tap(at: Point) {
    const id = editor.clipAt(at)
    if (tool.value === 'zoom') return zoom.zoomAt(at, 1.5, grid()!)
    if (tool.value === 'select' || (id && tool.value !== 'delete' && tool.value !== 'mute')) {
      const others = tool.value === 'select' && id ? selected.value.filter(other => other !== id) : []
      selected.value = id && !selected.value.includes(id) ? [...others, id] : others
      return
    }
    begin(at)
    editor.up()
  }

  useTouch(grid, {
    tap,
    direct: at => onGrip(at) || !['draw', 'zoom'].includes(tool.value),
    hold: at => begin(at, ['draw', 'zoom'].includes(tool.value) && !editor.clipAt(at)),
    move: editor.over,
    drop: editor.up,
    pinch: zoom.pinch,
  })
}
