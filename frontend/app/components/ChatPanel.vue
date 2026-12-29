<script setup lang="ts">
import { useDocumentVisibility } from '@vueuse/core'
import { X as CloseIcon } from '@lucide/vue'

// The panel on the right, the counterpart of the sound browser: the chat of the room, and the comments
// on tracks, patterns and clips. What is shown here counts as read, as long as the page is in view.
const { open, tab, place } = useChatPanel()
const { unread, markRead } = useMessages()
const visibility = useDocumentVisibility()

const TABS = [{ id: 'chat', label: 'Chat' }, { id: 'comments', label: 'Kommentare' }] as const
const news = computed(() => ({ chat: unread.value.filter(m => !m.target).length, comments: unread.value.filter(m => m.target).length }))

// The place is gone (someone deleted the track): back to all comments.
const { tracks } = useRoom()
const { patterns } = usePatterns()
const { clips } = usePlaylist()
watch([tracks, patterns, clips], () => {
  const at = place.value
  if (at && !(at.kind === 'clip' ? clips.value[at.id] : (at.kind === 'track' ? tracks : patterns).value.some(p => p.id === at.id))) place.value = null
})

watchEffect(() => {
  if (!open.value || visibility.value !== 'visible') return
  const at = place.value
  const seen = unread.value.filter(m => tab.value === 'chat' ? !m.target : m.target && (!at || (m.target.kind === at.kind && m.target.id === at.id)))
  if (seen.length) markRead(seen)
})

function choose(id: 'chat' | 'comments') {
  tab.value = id
  place.value = null
}
</script>

<template>
  <section v-if="open" aria-label="Chat und Kommentare" class="flex flex-col bg-panel">
    <div class="flex h-9 shrink-0 items-center border-b pr-1 pointer-coarse:h-11">
      <button
        v-for="t in TABS"
        :key="t.id"
        class="silk flex h-full items-center gap-1.5 border-b-2 px-3"
        :class="tab === t.id ? 'border-text text-text' : 'border-transparent text-text-muted hover:text-text'"
        :aria-pressed="tab === t.id"
        @click="choose(t.id)"
      >
        {{ t.label }}
        <span v-if="news[t.id]" class="rounded-full bg-text px-1.5 font-mono text-[10px] tracking-normal text-on-text">{{ news[t.id] }}<span class="sr-only"> ungelesen</span></span>
      </button>
      <button class="ml-auto flex size-7 items-center justify-center rounded-sm text-text-muted hover:bg-raised hover:text-text pointer-coarse:size-11" aria-label="Chat schließen" title="Schließen (Alt+F9)" @click="open = false">
        <CloseIcon class="size-4" aria-hidden="true" />
      </button>
    </div>
    <ChatLog v-if="tab === 'chat'" />
    <CommentList v-else />
  </section>
</template>
