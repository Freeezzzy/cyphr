<script setup lang="ts">
import type { Template } from '~/types/room'

// A miniature of a drum style's pattern: one line per track, a filled cell per note.
// A shorter track is drawn shorter, so the polymeter is visible before the room exists.
defineProps<{ template: Template }>()
</script>

<template>
  <div class="flex flex-col gap-0.5" aria-hidden="true">
    <div v-for="track in template.tracks" :key="track.name" class="flex gap-px">
      <span
        v-for="step in track.steps"
        :key="step"
        class="size-1.5"
        :class="track.notes.includes(step - 1) ? 'bg-free-note' : 'bg-pad'"
      />
    </div>
  </div>
</template>
