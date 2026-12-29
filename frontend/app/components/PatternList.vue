<script setup lang="ts">
import { ChevronRight as ChevronIcon, Plus as PlusIcon } from '@lucide/vue'

// The pattern list on the right, like FL Studio's pattern picker: every pattern of the room, in its
// creator's color, with the initials of whoever else is in it. A click makes it the pattern I work
// on; the arrow opens it to show what is in it (see PatternContents); dragging it into the playlist
// places it there. The pattern picker in the toolbar stays for quick switching.
const { patterns, current, select } = usePatterns()
const { create } = usePatternActions()
const { barsOf } = usePlaylist()
const { visitors, colorOf } = usePatternVisitors()

// Which patterns are open; the one I work on is open at first.
const opened = ref<string[]>(current.value ? [current.value] : [])
const toggle = (id: string) => (opened.value = opened.value.includes(id) ? opened.value.filter(other => other !== id) : [...opened.value, id])

function onDragStart(event: DragEvent, id: string) {
  event.dataTransfer?.setData(PATTERN_DRAG, id)
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'copy'
}
</script>

<template>
  <nav aria-label="Patterns" class="flex min-h-0 flex-1 flex-col bg-panel">
    <div class="flex h-9 shrink-0 items-center border-b pl-3 pr-1">
      <h2 class="silk flex-1 text-text-muted">
        Patterns
      </h2>
      <button class="flex size-7 items-center justify-center rounded-sm text-text-muted hover:bg-raised hover:text-text" aria-label="Neues Pattern" title="Neues Pattern" @click="create">
        <PlusIcon class="size-4" aria-hidden="true" />
      </button>
    </div>
    <ul class="min-h-0 flex-1 overflow-y-auto py-1">
      <li v-for="p in patterns" :key="p.id" class="border-b border-border">
        <div class="group flex items-center" draggable="true" @dragstart="onDragStart($event, p.id)">
          <button
            class="flex h-9 w-8 shrink-0 items-center justify-center text-text-muted hover:text-text pointer-coarse:h-11"
            :aria-expanded="opened.includes(p.id)"
            :aria-controls="`pattern-contents-${p.id}`"
            :aria-label="`Inhalt von ${p.name}`"
            @click="toggle(p.id)"
          >
            <ChevronIcon class="size-4 transition-transform" :class="opened.includes(p.id) && 'rotate-90'" aria-hidden="true" />
          </button>
          <button
            class="flex h-9 min-w-0 flex-1 items-center gap-2 pr-3 text-left text-sm hover:bg-raised aria-current:font-semibold pointer-coarse:h-11"
            :aria-current="p.id === current"
            title="Klick: daran arbeiten · in die Playlist ziehen: setzen"
            @click="select(p.id)"
          >
            <span class="size-2.5 shrink-0 rounded-[2px]" :class="p.id === current && 'ring-2 ring-text ring-offset-1 ring-offset-panel'" :style="{ backgroundColor: colorOf(p.creatorId) }" aria-hidden="true" />
            <span class="min-w-0 flex-1 truncate">{{ p.name }}</span>
            <span v-if="visitors[p.id]" class="flex -space-x-1.5">
              <PersonBadge v-for="[id, visitor] in visitors[p.id]" :key="id" :name="visitor.name" :color-index="visitor.colorIndex" class="size-5! text-[9px]" />
            </span>
            <span class="font-mono text-xs text-text-muted">{{ barsOf(p.id) }}T</span>
          </button>
          <CommentMark kind="pattern" :target-id="p.id" :name="p.name" class="mr-2" />
        </div>
        <PatternContents v-if="opened.includes(p.id)" :id="`pattern-contents-${p.id}`" :pattern-id="p.id" />
      </li>
    </ul>
  </nav>
</template>
