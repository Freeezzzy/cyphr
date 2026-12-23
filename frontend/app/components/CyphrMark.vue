<script setup lang="ts">
// The mark: a synth knob whose value ring is open on the right, so it reads as a C.
// The ring is split into the four person colors, one for each seat in a room. Then the name.
// small: only the knob and a smaller name, for the toolbar.
withDefaults(defineProps<{ small?: boolean }>(), { small: false })

const SEGMENTS: [number, number][] = [[47, 110], [114, 178], [182, 246], [250, 313]]
const point = (radius: number, degrees: number) => {
  const rad = (degrees * Math.PI) / 180
  return `${24 + radius * Math.cos(rad)} ${24 + radius * Math.sin(rad)}`
}
const arc = ([from, to]: [number, number]) => `M ${point(19, from)} A 19 19 0 0 1 ${point(19, to)}`
</script>

<template>
  <span class="flex items-center" :class="small ? 'gap-2' : 'gap-3'">
    <svg :class="small ? 'size-7' : 'size-10'" viewBox="0 0 48 48" aria-hidden="true">
      <path v-for="(segment, i) in SEGMENTS" :key="i" :d="arc(segment)" :stroke="personColor(i)" stroke-width="5" fill="none" />
      <circle cx="24" cy="24" r="12" fill="var(--raised)" stroke="var(--pad-edge)" stroke-width="1" />
      <line x1="24" y1="24" :x2="24 + 9 * Math.cos(-Math.PI / 4)" :y2="24 + 9 * Math.sin(-Math.PI / 4)" stroke="var(--text)" stroke-width="2.5" stroke-linecap="round" />
    </svg>
    <span class="font-display pt-1" :class="small ? 'text-2xl' : 'text-3xl'">Cyphr</span>
  </span>
</template>
