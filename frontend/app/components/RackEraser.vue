<script setup lang="ts">
import { Eraser as EraserIcon } from '@lucide/vue'

// The eraser of the channel rack, on a touch screen only (a mouse has the right button): while it is on,
// a finger clears every step it touches, across tracks (see usePaint). Filled while on, so it is not forgotten.
const erasing = useRackEraser()
</script>

<template>
  <button
    class="flex h-11 shrink-0 items-center gap-1.5 rounded-sm px-2.5 text-sm hover:bg-raised aria-pressed:bg-text aria-pressed:text-on-text"
    :aria-pressed="erasing"
    @click="erasing = !erasing"
  >
    <EraserIcon class="size-4" aria-hidden="true" />Radieren
  </button>
</template>
