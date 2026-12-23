<script setup lang="ts">
// The heads of the playlist's lanes, as the track heads in FL Studio: "Spur 1", "Spur 2" … with a
// light on the right that mutes the lane for me (personal, like muting a channel). Dragging the lower
// edge of a head makes all lanes taller or lower (the same as Alt + wheel); the edge follows the mouse.
const props = defineProps<{ lanes: number }>()
const height = defineModel<number>('height', { required: true })
const { mutedLanes, toggleLane } = usePlaylist()
const MIN = 28
const MAX = 160

function drag(event: PointerEvent, lane: number) {
  if (event.button !== 0) return
  const from = height.value
  const handle = event.currentTarget as HTMLElement
  handle.setPointerCapture(event.pointerId)
  // The edge of lane n moves n + 1 times as far as one lane grows.
  const move = (e: PointerEvent) => (height.value = Math.round(Math.min(MAX, Math.max(MIN, from + (e.clientY - event.clientY) / (lane + 1)))))
  handle.addEventListener('pointermove', move)
  handle.addEventListener('pointerup', () => handle.removeEventListener('pointermove', move), { once: true })
}
</script>

<template>
  <ol class="sticky left-0 z-20 w-28 shrink-0 border-r bg-panel" aria-label="Spuren">
    <li v-for="lane in props.lanes" :key="lane" class="relative flex items-start justify-between border-b px-2 pt-1.5" :style="{ height: `${height}px` }">
      <span class="text-xs" :class="mutedLanes[lane - 1] ? 'text-text-muted line-through' : 'text-text-muted'">Spur {{ lane }}</span>
      <button
        class="-mr-1 -mt-0.5 flex size-6 items-center justify-center rounded-full pointer-coarse:size-9"
        :aria-pressed="!mutedLanes[lane - 1]"
        :aria-label="`Spur ${lane} hören (nur für dich)`"
        :title="mutedLanes[lane - 1] ? 'Stumm – Klick: wieder hören' : 'Klick: stumm (nur für dich)'"
        @click="toggleLane(lane - 1)"
      >
        <span class="size-2.5 rounded-full" :class="mutedLanes[lane - 1] ? 'bg-led-off' : 'bg-text shadow-[0_0_6px_var(--text)]'" />
      </button>
      <div class="absolute inset-x-0 -bottom-0.5 h-1.5 cursor-ns-resize touch-none hover:bg-line/60" title="Ziehen ändert die Höhe der Spuren" aria-hidden="true" @pointerdown="drag($event, lane - 1)" @dblclick="height = 44" />
    </li>
  </ol>
</template>
