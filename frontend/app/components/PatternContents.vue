<script setup lang="ts">
// What is in a pattern, shown when it is opened in the pattern list: every track with notes in it,
// with its owner's color and a thin line of its notes across the track's length (one tick per step
// that sounds, whatever the pitch). Tracks without notes in this pattern are left out.
const props = defineProps<{ patternId: string }>()
const { tracks, allNotes } = useRoom()
const { cellOf } = usePatterns()
const { colorOf } = usePatternVisitors()

const rows = computed(() => {
  const starts = new Map<string, Set<number>>()
  for (const key of Object.keys(allNotes.value)) {
    const { patternId, trackId, start } = parseNoteKey(key)
    if (patternId === props.patternId) (starts.get(trackId) ?? starts.set(trackId, new Set()).get(trackId)!).add(start)
  }
  return tracks.value.filter(track => starts.has(track.id)).map(track => ({
    track,
    steps: cellOf(props.patternId, track.id).steps,
    starts: [...starts.get(track.id)!],
  }))
})
</script>

<template>
  <ul v-if="rows.length" class="flex flex-col gap-1 pb-2 pl-8 pr-3">
    <li v-for="row in rows" :key="row.track.id" class="flex h-5 items-center gap-2 text-xs">
      <span class="size-2 shrink-0 rounded-full" :style="{ backgroundColor: colorOf(row.track.ownerId) }" aria-hidden="true" />
      <span class="w-20 shrink-0 truncate text-text-muted">{{ row.track.name }}</span>
      <span class="relative h-3 min-w-0 flex-1 rounded-[2px] bg-surface" aria-hidden="true">
        <span
          v-for="start in row.starts"
          :key="start"
          class="absolute inset-y-0.5 min-w-0.5 rounded-[1px]"
          :style="{ left: `${(start / row.steps) * 100}%`, width: `${100 / row.steps}%`, backgroundColor: colorOf(row.track.ownerId) }"
        />
      </span>
      <span class="sr-only">{{ row.starts.length }} {{ row.starts.length === 1 ? 'Schritt' : 'Schritte' }} mit Noten</span>
    </li>
  </ul>
  <p v-else class="pb-2 pl-8 pr-3 text-xs text-text-muted">
    Noch keine Noten.
  </p>
</template>
