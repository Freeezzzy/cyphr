<script setup lang="ts">
import { useElementSize, useScroll } from '@vueuse/core'

// The overview strip above the bar numbers, as in FL Studio: the whole song in small, and a frame
// around the part that is in view. Dragging the frame scrolls; dragging one of its ends zooms (the
// other end stays put); a click beside it jumps there. scroller: the playlist's scrolling area.
const props = defineProps<{ scroller?: HTMLElement; bars: number; lanes: number }>()
const barWidth = defineModel<number>('bar', { required: true })
const { clips, clipBars } = usePlaylist()
const { room } = useRoom()
const colorOf = (userId?: string) => personColor(room.value?.members.find(member => member.id === userId)?.colorIndex ?? -1)
const HEIGHT = 20 // h-5
const HEAD = 112 // the lane heads (w-28) on the left do not belong to the bars
const MIN_BAR = 12
const MAX_BAR = 160

const strip = ref<HTMLElement>()
const { width } = useElementSize(strip)
const { x: scrollX } = useScroll(() => props.scroller)
const scale = computed(() => width.value / props.bars)
const view = computed(() => {
  const visible = ((props.scroller?.clientWidth ?? 0) - HEAD) / barWidth.value
  return { start: scrollX.value / barWidth.value, bars: Math.min(props.bars, visible) }
})

// Dragging: '' the frame, 'w' or 'e' one of its ends. Everything is worked out from where the drag began.
function drag(event: PointerEvent, end: '' | 'w' | 'e') {
  if (event.button !== 0 || !props.scroller) return
  event.stopPropagation()
  const handle = event.currentTarget as HTMLElement
  handle.setPointerCapture(event.pointerId)
  const from = { ...view.value }
  const visibleWidth = props.scroller.clientWidth - HEAD
  const move = async (e: PointerEvent) => {
    const d = (e.clientX - event.clientX) / scale.value
    let start = from.start
    let bars = from.bars
    if (end === '') start += d
    if (end === 'e') bars = from.bars + d
    if (end === 'w') (start = from.start + d), (bars = from.bars - d)
    barWidth.value = Math.round(Math.min(MAX_BAR, Math.max(MIN_BAR, visibleWidth / Math.max(1, bars))))
    await nextTick()
    props.scroller!.scrollLeft = Math.max(0, start) * barWidth.value
  }
  handle.addEventListener('pointermove', move)
  handle.addEventListener('pointerup', () => handle.removeEventListener('pointermove', move), { once: true })
}

// A click on the strip beside the frame puts that spot in the middle of the view.
function jump(event: MouseEvent) {
  if (!props.scroller || !strip.value) return
  const bar = (event.clientX - strip.value.getBoundingClientRect().left) / scale.value
  props.scroller.scrollLeft = Math.max(0, bar - view.value.bars / 2) * barWidth.value
}
</script>

<template>
  <div ref="strip" class="relative h-5 cursor-pointer bg-surface" aria-hidden="true" @click="jump">
    <span
      v-for="clip in clips"
      :key="clip.id"
      class="absolute rounded-[1px]"
      :class="clip.muted && 'opacity-40'"
      :style="{
        left: `${clip.bar * scale}px`,
        width: `${Math.max(2, clipBars(clip) * scale - 1)}px`,
        top: `${2 + (clip.lane / Math.max(1, lanes)) * (HEIGHT - 4)}px`,
        height: `${Math.max(2, (HEIGHT - 4) / Math.max(1, lanes) - 0.5)}px`,
        backgroundColor: colorOf(clip.userId),
      }"
    />
    <div
      class="absolute inset-y-0 cursor-grab rounded-[2px] border border-text/70 bg-text/10 active:cursor-grabbing"
      :style="{ left: `${view.start * scale}px`, width: `${Math.max(8, view.bars * scale)}px` }"
      title="Ziehen scrollt, an den Enden ziehen zoomt"
      @pointerdown="drag($event, '')"
      @click.stop
    >
      <span class="absolute inset-y-0 -left-1 w-2 cursor-ew-resize" @pointerdown="drag($event, 'w')" />
      <span class="absolute inset-y-0 -right-1 w-2 cursor-ew-resize" @pointerdown="drag($event, 'e')" />
    </div>
  </div>
</template>
