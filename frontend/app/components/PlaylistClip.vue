<script setup lang="ts">
// What a clip in the playlist shows: a header strip in the color of whoever placed it, with the
// pattern's name, and below it a small picture of its notes, one line per track, as in a DAW.
// repeats: how often the pattern fits into the clip (2.5 = a clip two and a half patterns long);
// each repetition is drawn again, separated by a thin line, as in FL Studio.
const props = defineProps<{ patternId: string; name: string; color: string; repeats: number }>()
const { allNotes } = useRoom()
const { barsOf } = usePlaylist()

const notes = computed(() => {
  const prefix = `${props.patternId}:`
  const found = Object.keys(allNotes.value).filter(key => key.startsWith(prefix)).map((key) => {
    const [, trackId, start] = key.split(':')
    return { trackId: trackId!, start: Number(start) }
  })
  const rows = [...new Set(found.map(note => note.trackId))]
  const steps = barsOf(props.patternId) * STEPS_PER_BAR
  return found.map(note => ({
    left: `${(note.start / steps) * 100}%`,
    width: `${100 / steps}%`,
    top: `${((rows.indexOf(note.trackId) + 0.5) / rows.length) * 100}%`,
  }))
})
</script>

<template>
  <span class="flex h-full w-full flex-col overflow-hidden rounded-sm border" :style="{ borderColor: color, backgroundColor: `color-mix(in srgb, ${color} 22%, var(--surface))` }">
    <span class="truncate px-1 text-[10px] font-semibold leading-3.5 text-surface" :style="{ backgroundColor: color }">{{ name }}</span>
    <span class="relative my-1 flex-1 overflow-hidden" aria-hidden="true">
      <span
        v-for="r in Math.ceil(repeats)"
        :key="r"
        class="absolute inset-y-0"
        :class="r > 1 && 'border-l'"
        :style="{ left: `${((r - 1) / repeats) * 100}%`, width: `${100 / repeats}%`, borderColor: color }"
      >
        <span v-for="(note, i) in notes" :key="i" class="absolute h-0.5 min-w-0.5 -translate-y-1/2" :style="{ ...note, backgroundColor: color }" />
      </span>
    </span>
  </span>
</template>
