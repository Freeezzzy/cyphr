<script setup lang="ts">
import { LayoutGrid as PatternIcon } from '@lucide/vue'

// What a clip in the playlist shows, as in FL Studio: a strip with a pattern symbol and the
// pattern's name, in the color of whoever placed it, and a dark body with a small picture of its
// notes as in FL: one row per track and pitch (higher pitches above, tracks in channel rack order),
// each note as long as it lasts, muted notes pale. A muted clip (mute tool) is pale and its name crossed out.
// repeats: how often the pattern fits into the clip (2.5 = a clip two and a half patterns long);
// each repetition is drawn again, separated by a thin line, as in FL Studio.
// narrow: the clip is too narrow for the symbol, so the name gets its room.
const props = defineProps<{ patternId: string; name: string; color: string; repeats: number; muted?: boolean; narrow?: boolean }>()
const { allNotes, tracks } = useRoom()
const { barsOf } = usePlaylist()

const notes = computed(() => {
  const order = (trackId: string) => tracks.value.findIndex(track => track.id === trackId)
  const found = Object.entries(allNotes.value)
    .map(([key, value]) => ({ ...parseNoteKey(key), length: value.length, muted: value.muted }))
    .filter(note => note.patternId === props.patternId)
  const rows = [...new Set(found.map(note => `${note.trackId}:${note.pitch}`))].sort((a, b) => {
    const [ta, pa] = a.split(':')
    const [tb, pb] = b.split(':')
    return order(ta!) - order(tb!) || Number(pb) - Number(pa)
  })
  const steps = barsOf(props.patternId) * STEPS_PER_BAR
  return found.map(note => ({
    left: `${(note.start / steps) * 100}%`,
    width: `${(note.length / steps) * 100}%`,
    top: `${((rows.indexOf(`${note.trackId}:${note.pitch}`) + 0.5) / rows.length) * 100}%`,
    height: `min(3px, max(1px, calc(100% / ${rows.length} - 1px)))`,
    opacity: note.muted ? 0.3 : 1,
  }))
})
</script>

<template>
  <span class="flex h-full w-full flex-col overflow-hidden rounded-[2px] border border-pad-edge bg-titlebar" :class="muted && 'opacity-40 grayscale'">
    <span class="flex items-center gap-1 truncate px-1 text-[10px] font-semibold leading-4 text-surface" :class="muted && 'line-through'" :style="{ backgroundColor: color }">
      <PatternIcon v-if="!narrow" class="size-2.5 shrink-0" aria-hidden="true" />{{ name }}
    </span>
    <span class="relative mx-0.5 my-1 flex-1 overflow-hidden" aria-hidden="true">
      <span
        v-for="r in Math.ceil(repeats)"
        :key="r"
        class="absolute inset-y-0"
        :class="r > 1 && 'border-l border-line'"
        :style="{ left: `${((r - 1) / repeats) * 100}%`, width: `${100 / repeats}%` }"
      >
        <span v-for="(note, i) in notes" :key="i" class="absolute min-w-0.5 -translate-y-1/2 rounded-[1px] bg-text/75" :style="note" />
      </span>
    </span>
  </span>
</template>
