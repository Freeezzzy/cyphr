<script setup lang="ts">
// The chat of the room. It stays at the newest message, unless I have scrolled up to read.
const { chat, write } = useMessages()
const log = ref<HTMLElement>()

function toEnd() {
  log.value?.scrollTo({ top: log.value.scrollHeight })
}
onMounted(toEnd)
watch(() => chat.value.at(-1)?.id, () => {
  const el = log.value
  if (el && el.scrollHeight - el.scrollTop - el.clientHeight < 80) nextTick(toEnd)
})

function send(text: string) {
  write(text)
  toEnd()
}
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <div ref="log" role="log" aria-label="Chat" class="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
      <p v-if="!chat.length" class="text-sm text-text-muted">
        Noch keine Nachrichten. Was du hier schreibst, sehen alle im Raum.
      </p>
      <MessageItem v-for="message in chat" :key="message.id" :message="message" />
    </div>
    <MessageInput label="Nachricht an alle" class="shrink-0 border-t p-2" @send="send" />
  </div>
</template>
