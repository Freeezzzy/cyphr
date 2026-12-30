<script setup lang="ts">
import type { Template } from '~/types/room'

// A miniature of the first bar of a style: one line per track, a filled cell per step with notes.
// A loop sounds all the time, so its line is filled. A shorter track is drawn shorter, so the polymeter is visible before the room exists.
defineProps<{ template: Template }>()
const BAR = 16

type Track = Template['tracks'][number]
const sounds = (track: Track, step: number) => !!loopBpm(track.sound) || track.notes.includes(step)
</script>

<template>
  <div class="flex flex-col gap-0.5" aria-hidden="true">
    <div v-for="track in template.tracks" :key="track.name" class="flex gap-px">
      <span
        v-for="step in Math.min(track.steps, BAR)"
        :key="step"
        class="size-1 sm:size-1.5"
        :class="sounds(track, step - 1) ? 'bg-free-note' : 'bg-pad'"
      />
    </div>
  </div>
</template>
