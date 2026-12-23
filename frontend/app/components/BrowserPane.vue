<script setup lang="ts">
import { useLocalStorage } from '@vueuse/core'

// The sound browser on the left, as in FL Studio: its right edge can be dragged to make it wider or
// narrower (or moved with the arrow keys once focused); the width stays in this browser.
// From lg it sits next to the workspace, below lg it opens over it. Alt+F8 shows or hides it.
const { browserOpen } = useWindows()
const width = useLocalStorage('cyphr-browser-width', 240)
const MIN = 180
const MAX = 480
const clamp = (value: number) => Math.min(MAX, Math.max(MIN, Math.round(value)))

function drag(event: PointerEvent) {
  if (event.button !== 0) return
  const start = width.value
  const handle = event.currentTarget as HTMLElement
  handle.setPointerCapture(event.pointerId)
  const move = (e: PointerEvent) => (width.value = clamp(start + e.clientX - event.clientX))
  handle.addEventListener('pointermove', move)
  handle.addEventListener('pointerup', () => handle.removeEventListener('pointermove', move), { once: true })
}

function onKey(event: KeyboardEvent) {
  const step = event.shiftKey ? 40 : 10
  if (event.key === 'ArrowLeft') width.value = clamp(width.value - step)
  else if (event.key === 'ArrowRight') width.value = clamp(width.value + step)
  else return
  event.preventDefault()
}
</script>

<template>
  <div
    v-show="browserOpen"
    class="absolute bottom-0 left-0 top-8 z-20 flex border-r shadow-edge lg:relative lg:top-0 lg:shadow-none"
    @keydown.escape="browserOpen = false"
  >
    <SoundBrowser class="flex" :style="{ width: `${width}px` }" />
    <div
      role="separator"
      tabindex="0"
      aria-orientation="vertical"
      aria-label="Breite des Sound-Browsers"
      :aria-valuenow="width"
      :aria-valuemin="MIN"
      :aria-valuemax="MAX"
      title="Ziehen ändert die Breite"
      class="absolute inset-y-0 -right-1 z-10 w-2 cursor-ew-resize touch-none hover:bg-line/60 focus-visible:bg-line"
      @pointerdown="drag"
      @keydown="onKey"
      @dblclick="width = 240"
    />
  </div>
</template>
