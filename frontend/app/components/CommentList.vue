<script setup lang="ts">
import { ArrowLeft as BackIcon, Crosshair as GoIcon } from '@lucide/vue'

// The comments: all of the room, newest first, or those of one place, where a new one can be written.
// Done ones are hidden until asked for.
const { threads, nameOf, write } = useMessages()
const { place, goTo } = useChatPanel()

const here = computed(() => threads.value.filter(t => !place.value || (t.target.kind === place.value.kind && t.target.id === place.value.id)))
const done = computed(() => here.value.filter(t => t.root.resolvedBy))
const showDone = ref(false)
const shown = computed(() => here.value.filter(t => showDone.value || !t.root.resolvedBy).reverse())
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <div v-if="place" class="flex shrink-0 items-center gap-1 border-b p-1">
      <button class="flex size-8 shrink-0 items-center justify-center rounded-sm hover:bg-raised pointer-coarse:size-11" aria-label="Alle Kommentare" title="Alle Kommentare" @click="place = null">
        <BackIcon class="size-4" aria-hidden="true" />
      </button>
      <h3 class="min-w-0 flex-1 truncate text-sm font-semibold">
        {{ nameOf(place) }}
      </h3>
      <button class="flex h-8 shrink-0 items-center gap-1.5 rounded-sm px-2 text-xs hover:bg-raised pointer-coarse:h-11" @click="goTo(place)">
        <GoIcon class="size-3.5" aria-hidden="true" />Zeigen
      </button>
    </div>
    <div class="min-h-0 flex-1 overflow-y-auto">
      <p v-if="!shown.length" class="p-3 text-sm text-text-muted">
        {{ place ? 'Hier gibt es keine offenen Kommentare.' : 'Keine offenen Kommentare. Kommentieren kannst du eine Spur (Rechtsklick oder Halten auf dem Namen), ein Pattern (Pattern-Auswahl) oder einen ausgewählten Clip.' }}
      </p>
      <ul>
        <li v-for="thread in shown" :key="thread.root.id" class="border-b p-3" :class="thread.root.resolvedBy && 'bg-surface'">
          <button v-if="!place" class="mb-2 flex max-w-full items-center gap-1.5 text-left text-xs text-text-muted hover:text-text pointer-coarse:min-h-11" :title="`${nameOf(thread.target)} zeigen`" @click="goTo(thread.target)">
            <GoIcon class="size-3.5 shrink-0" aria-hidden="true" /><span class="truncate">{{ nameOf(thread.target) }}</span>
          </button>
          <CommentThread :root="thread.root" :answers="thread.answers" />
        </li>
      </ul>
      <button v-if="done.length" class="h-9 px-3 text-xs text-text-muted hover:text-text pointer-coarse:h-11" :aria-pressed="showDone" @click="showDone = !showDone">
        {{ showDone ? 'Erledigte ausblenden' : `Erledigte anzeigen (${done.length})` }}
      </button>
    </div>
    <MessageInput v-if="place" :key="`${place.kind}:${place.id}`" label="Kommentar schreiben" focus class="shrink-0 border-t p-2" @send="text => write(text, place!)" />
  </div>
</template>
