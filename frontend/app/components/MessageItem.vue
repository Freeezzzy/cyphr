<script setup lang="ts">
import { Pencil as EditIcon, Trash2 as TrashIcon } from '@lucide/vue'
import type { Message } from '~/types/room'

// One message: who, when, what. My own ones I can edit and delete; a comment with answers stays, because
// the answers would go with it. The text is only ever put in as text ({{ }}), never as HTML, so nobody
// can smuggle a script into the page of the others.
const props = defineProps<{ message: Message; answered?: boolean }>()
const { authorOf, isMine, edit, remove } = useMessages()

const author = computed(() => authorOf(props.message.userId))
const mine = computed(() => isMine(props.message))
const editing = ref(false)
const BUTTON = 'flex size-6 items-center justify-center rounded-sm text-text-muted hover:bg-raised hover:text-text pointer-coarse:size-11'

const when = computed(() => {
  const date = new Date(props.message.createdAt)
  const time = date.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
  return date.toDateString() === new Date().toDateString() ? time : `${date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })} ${time}`
})

function save(text: string) {
  if (text !== props.message.text) edit(props.message.id, text)
  editing.value = false
}

function onDelete() {
  if (window.confirm('Diese Nachricht löschen?')) remove(props.message.id)
}
</script>

<template>
  <article class="flex gap-2 text-sm">
    <PersonBadge :name="author?.name ?? '?'" :color-index="author?.colorIndex" :you="mine" class="size-6! text-[10px]" aria-hidden="true" />
    <div class="min-w-0 flex-1">
      <header class="flex min-h-6 items-center gap-2">
        <span class="truncate font-semibold">{{ mine ? 'Du' : author?.name ?? 'Unbekannt' }}</span>
        <time :datetime="message.createdAt" class="shrink-0 font-mono text-[10px] text-text-muted">{{ when }}</time>
        <span v-if="message.edited" class="shrink-0 text-xs text-text-muted">bearbeitet</span>
        <span v-if="mine && !editing" class="ml-auto flex shrink-0">
          <button :class="BUTTON" aria-label="Nachricht bearbeiten" title="Bearbeiten" @click="editing = true">
            <EditIcon class="size-3.5" aria-hidden="true" />
          </button>
          <button v-if="!answered" :class="BUTTON" aria-label="Nachricht löschen" title="Löschen" @click="onDelete">
            <TrashIcon class="size-3.5" aria-hidden="true" />
          </button>
        </span>
      </header>
      <div v-if="editing" @keydown.escape.stop="editing = false">
        <MessageInput label="Nachricht bearbeiten" :start="message.text" focus @send="save" />
        <button class="h-8 text-xs text-text-muted hover:text-text pointer-coarse:h-11" @click="editing = false">
          Abbrechen
        </button>
      </div>
      <p v-else class="whitespace-pre-wrap wrap-anywhere">{{ message.text }}</p>
    </div>
  </article>
</template>
