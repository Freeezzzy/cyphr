<script setup lang="ts">
import { LayoutGrid as PatternIcon } from '@lucide/vue'

// What a clip in the playlist shows, as in FL Studio: a strip with a pattern symbol and the
// pattern's name, in the color of whoever placed it, and a dark body with a small picture of its
// notes, one line per track. A muted clip (mute tool) is pale and its name crossed out.
// repeats: how often the pattern fits into the clip (2.5 = a clip two and a half patterns long);
// each repetition is drawn again, separated by a thin line, as in FL Studio.
const props = defineProps<{ patternId: string; name: string; color: string; repeats: number; muted?: boolean }>()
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
  <span class="flex h-full w-full flex-col overflow-hidden rounded-[2px] border border-pad-edge bg-titlebar" :class="muted && 'opacity-40 grayscale'">
    <span class="flex items-center gap-1 truncate px-1 text-[10px] font-semibold leading-4 text-surface" :class="muted && 'line-through'" :style="{ backgroundColor: color }">
      <PatternIcon class="size-2.5 shrink-0" aria-hidden="true" />{{ name }}
    </span>
    <span class="relative my-1 flex-1 overflow-hidden" aria-hidden="true">
      <span
        v-for="r in Math.ceil(repeats)"
        :key="r"
        class="absolute inset-y-0"
        :class="r > 1 && 'border-l border-line'"
        :style="{ left: `${((r - 1) / repeats) * 100}%`, width: `${100 / repeats}%` }"
      >
        <span v-for="(note, i) in notes" :key="i" class="absolute h-0.5 min-w-0.5 -translate-y-1/2 bg-text-muted" :style="note" />
      </span>
    </span>
  </span>
</template>
