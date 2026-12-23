<script setup lang="ts">
import { useLocalStorage } from '@vueuse/core'

// A docked side panel next to the workspace, as the browser in FL Studio: the sound browser on the
// left, the pattern list on the right. Its inner edge can be dragged to make it wider or narrower
// (or moved with the arrow keys once focused; a double click sets it back); the width stays in this
// browser. From lg it sits next to the workspace, below lg it opens over it, under the title bar.
const props = defineProps<{ side: 'left' | 'right'; label: string; name: string; start: number }>()
const open = defineModel<boolean>('open', { required: true })
const width = useLocalStorage(`cyphr-pane-${props.name}`, props.start)
const MIN = 180
const MAX = 480
const clamp = (value: number) => Math.min(MAX, Math.max(MIN, Math.round(value)))
// Dragging to the right makes the left panel wider and the right panel narrower.
const sign = props.side === 'left' ? 1 : -1

function drag(event: PointerEvent) {
  if (event.button !== 0) return
  const start = width.value
  const handle = event.currentTarget as HTMLElement
  handle.setPointerCapture(event.pointerId)
  const move = (e: PointerEvent) => (width.value = clamp(start + sign * (e.clientX - event.clientX)))
  handle.addEventListener('pointermove', move)
  handle.addEventListener('pointerup', () => handle.removeEventListener('pointermove', move), { once: true })
}

function onKey(event: KeyboardEvent) {
  const step = (event.shiftKey ? 40 : 10) * sign
  if (event.key === 'ArrowLeft') width.value = clamp(width.value - step)
  else if (event.key === 'ArrowRight') width.value = clamp(width.value + step)
  else return
  event.preventDefault()
}
</script>

<template>
  <div
    v-show="open"
    class="absolute bottom-0 top-8 z-20 flex shadow-edge lg:relative lg:top-0 lg:shadow-none"
    :class="side === 'left' ? 'left-0 border-r' : 'right-0 border-l'"
    @keydown.escape="open = false"
  >
    <div class="flex min-w-0 flex-1 flex-col" :style="{ width: `${width}px` }">
      <slot />
    </div>
    <div
      role="separator"
      tabindex="0"
      aria-orientation="vertical"
      :aria-label="`Breite: ${label}`"
      :aria-valuenow="width"
      :aria-valuemin="MIN"
      :aria-valuemax="MAX"
      title="Ziehen ändert die Breite"
      class="absolute inset-y-0 z-10 w-2 cursor-ew-resize touch-none hover:bg-line/60 focus-visible:bg-line"
      :class="side === 'left' ? '-right-1' : '-left-1'"
      @pointerdown="drag"
      @keydown="onKey"
      @dblclick="width = start"
    />
  </div>
</template>
