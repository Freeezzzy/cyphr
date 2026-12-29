<script setup lang="ts">
import { MessageSquare as ChatIcon } from '@lucide/vue'

// Opens and closes the chat in the toolbar. The number counts what I have not read yet, chat and comments together.
const { chatOpen } = useWindows()
const { unread } = useMessages()
</script>

<template>
  <button
    class="relative flex size-10 shrink-0 items-center justify-center rounded-sm hover:bg-raised aria-pressed:bg-raised pointer-coarse:size-11"
    :aria-pressed="chatOpen"
    :aria-label="`Chat und Kommentare${unread.length ? `, ${unread.length} ungelesen` : ''}`"
    title="Chat und Kommentare (Alt+F9)"
    @click="chatOpen = !chatOpen"
  >
    <ChatIcon class="size-4" aria-hidden="true" />
    <span v-if="unread.length" class="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-text px-1 font-mono text-[10px] text-on-text" aria-hidden="true">{{ unread.length > 99 ? '99+' : unread.length }}</span>
  </button>
</template>
