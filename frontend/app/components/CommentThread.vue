<script setup lang="ts">
import { Check as CheckIcon, RotateCcw as ReopenIcon } from '@lucide/vue'
import type { Message } from '~/types/room'

// A comment with its answers. Its author, or whoever owns what it hangs on, marks it as done or opens it again.
const props = defineProps<{ root: Message; answers: Message[] }>()
const { answer, resolve, mayResolve, authorOf } = useMessages()
const answering = ref(false)
const BUTTON = 'flex h-8 items-center gap-1.5 rounded-sm px-2 text-xs text-text-muted hover:bg-raised hover:text-text pointer-coarse:h-11'

function send(text: string) {
  answer(props.root.id, text)
  answering.value = false
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <MessageItem :message="root" :answered="answers.length > 0" />
    <div v-if="answers.length" class="ml-8 flex flex-col gap-2">
      <MessageItem v-for="message in answers" :key="message.id" :message="message" />
    </div>
    <div class="ml-6">
      <p v-if="root.resolvedBy" class="px-2 text-xs text-text-muted">
        Erledigt von {{ authorOf(root.resolvedBy)?.name ?? 'Unbekannt' }}
      </p>
      <div v-if="answering" class="pl-2" @keydown.escape.stop="answering = false">
        <MessageInput label="Antwort schreiben" focus @send="send" />
      </div>
      <div v-else class="flex flex-wrap">
        <button :class="BUTTON" @click="answering = true">
          Antworten
        </button>
        <button v-if="mayResolve(root)" :class="BUTTON" @click="resolve(root.id, !root.resolvedBy)">
          <ReopenIcon v-if="root.resolvedBy" class="size-3.5" aria-hidden="true" /><CheckIcon v-else class="size-3.5" aria-hidden="true" />
          {{ root.resolvedBy ? 'Wieder öffnen' : 'Erledigt' }}
        </button>
      </div>
    </div>
  </div>
</template>
