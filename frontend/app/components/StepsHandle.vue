<script setup lang="ts">
import type { Track } from '~/types/room'

// The grip right behind a track's last step: dragging it to the right gives the track more steps in
// this pattern, to the left fewer (1–64). While dragging, a dashed outline shows the steps that come
// or go, with the new number; it is sent on letting go. A double click sets it back to 16.
// Only for whoever may edit the track here; the number field at the end of the row stays (keyboard).
const props = defineProps<{ track: Track }>()
const { setSteps } = usePatterns()
const MAX_STEPS = 64
const shown = ref<number | null>(null)
const pad = ref(32)

// How wide n steps are: pads with 2 px between them, 8 px between groups of four.
const widthOf = (n: number) => (n < 1 ? 0 : n * pad.value + (n - 1) * 2 + (Math.ceil(n / 4) - 1) * 6)
const delta = computed(() => (shown.value === null ? 0 : widthOf(shown.value) - widthOf(props.track.steps)))

function drag(event: PointerEvent) {
  if (event.button !== 0) return
  const handle = event.currentTarget as HTMLElement
  pad.value = handle.closest('[role=row]')?.querySelector<HTMLElement>('[data-step]')?.offsetWidth ?? 32
  handle.setPointerCapture(event.pointerId)
  // On average a step takes its pad, 2 px, and a quarter of the 6 px extra between groups.
  const unit = pad.value + 3.5
  const move = (e: PointerEvent) => (shown.value = Math.min(MAX_STEPS, Math.max(1, props.track.steps + Math.round((e.clientX - event.clientX) / unit))))
  handle.addEventListener('pointermove', move)
  handle.addEventListener('pointerup', () => {
    handle.removeEventListener('pointermove', move)
    if (shown.value !== null && shown.value !== props.track.steps) setSteps(props.track.id, shown.value)
    shown.value = null
  }, { once: true })
}
</script>

<template>
  <div class="relative flex w-3 shrink-0 items-center self-stretch">
    <div
      class="relative h-[calc(var(--pad)-4px)] w-1.5 pointer-coarse:before:absolute pointer-coarse:before:-left-2 pointer-coarse:before:-right-6 pointer-coarse:before:inset-y-0 pointer-coarse:before:content-[''] cursor-ew-resize touch-none rounded-full bg-line hover:bg-text-muted"
      :class="shown !== null && 'bg-text'"
      :title="`${track.steps} Steps – ziehen ändert die Länge in diesem Pattern, Doppelklick: 16`"
      aria-hidden="true"
      @pointerdown="drag"
      @dblclick="track.steps !== 16 && setSteps(track.id, 16)"
    />
    <template v-if="shown !== null">
      <div
        class="pointer-events-none absolute inset-y-0.5 rounded-sm border-2 border-dashed"
        :class="delta >= 0 ? 'left-0 border-text' : 'right-full mr-2 border-destructive bg-destructive/10'"
        :style="{ width: `${Math.abs(delta)}px` }"
        aria-hidden="true"
      />
      <span class="pointer-events-none absolute -top-5 right-0 whitespace-nowrap rounded-sm bg-text px-1 font-mono text-[10px] text-on-text" role="status">
        {{ shown }} Steps
      </span>
    </template>
  </div>
</template>
