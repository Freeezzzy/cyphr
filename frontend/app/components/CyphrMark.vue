<script setup lang="ts">
// The mark: drum pads in a grid of 3 × 4, the lit ones form a C. Along the C, two pads after
// another share one person color, so each of the four seats in a room appears twice. Then the name.
// small: a smaller mark and name, for the toolbars.
withDefaults(defineProps<{ small?: boolean }>(), { small: false })

const PAD = 12
const GAP = 2
// The C from its top right end to its bottom right end; [column, row].
const C: [number, number][] = [[2, 0], [1, 0], [0, 0], [0, 1], [0, 2], [0, 3], [1, 3], [2, 3]]
const pads = Array.from({ length: 12 }, (_, i) => {
  const column = i % 3
  const row = Math.floor(i / 3)
  const along = C.findIndex(([c, r]) => c === column && r === row)
  return { x: column * (PAD + GAP), y: row * (PAD + GAP), fill: along < 0 ? 'var(--pad)' : personColor(Math.floor(along / 2)) }
})
</script>

<template>
  <span class="flex items-center" :class="small ? 'gap-2' : 'gap-3'">
    <svg :class="small ? 'h-7' : 'h-10'" viewBox="0 0 40 54" aria-hidden="true">
      <rect v-for="(pad, i) in pads" :key="i" :x="pad.x" :y="pad.y" :width="PAD" :height="PAD" rx="2" :fill="pad.fill" />
    </svg>
    <span class="font-display pt-1" :class="small ? 'text-2xl' : 'text-3xl'">Cyphr</span>
  </span>
</template>
