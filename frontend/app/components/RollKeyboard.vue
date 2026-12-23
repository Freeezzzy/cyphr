<script setup lang="ts">
// The drawn keyboard at the left of the piano roll, highest key on top. A click plays the key,
// as in FL Studio. Each C carries its name; the rows line up with the rows of the roll (row px each).
defineProps<{ pitches: number[]; row: number; sound: string }>()
const { audition } = useTransport()
</script>

<template>
  <div class="sticky left-0 z-20 flex w-16 shrink-0 flex-col bg-panel" aria-hidden="true">
    <button
      v-for="pitch in pitches"
      :key="pitch"
      tabindex="-1"
      :data-pitch="pitch"
      class="flex shrink-0 scroll-mt-28 items-center justify-end rounded-r-sm border-b border-pad-edge/40 pr-1.5 font-mono text-[10px]"
      :class="isBlackKey(pitch) ? 'bg-[linear-gradient(to_right,var(--lcd)_65%,var(--text)_65%)] text-text-muted' : 'bg-text text-on-text active:bg-text-muted'"
      :style="{ height: `${row}px` }"
      @pointerdown="audition(sound, pitch)"
    >
      <span v-if="pitch % 12 === 0">{{ noteName(pitch) }}</span>
    </button>
  </div>
</template>
