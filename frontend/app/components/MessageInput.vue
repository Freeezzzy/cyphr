<script setup lang="ts">
import { SendHorizontal as SendIcon } from '@lucide/vue'

// Where a message is written: Enter sends, Shift+Enter starts a new line. While the connection is
// down nothing can be sent, and the text stays here.
const props = defineProps<{ label: string; start?: string; focus?: boolean }>()
const emit = defineEmits<{ send: [text: string] }>()
const { status } = useLive()

const text = ref(props.start ?? '')
const field = ref<HTMLTextAreaElement>()
const ready = computed(() => !!text.value.trim() && status.value === 'open')
onMounted(() => props.focus && field.value?.focus())

function submit() {
  if (!ready.value) return
  emit('send', text.value.trim())
  text.value = ''
}

// While an input method composes a character, Enter only confirms that character.
function onEnter(event: KeyboardEvent) {
  if (event.shiftKey || event.isComposing) return
  event.preventDefault()
  submit()
}
</script>

<template>
  <form class="flex items-end gap-1" @submit.prevent="submit">
    <textarea
      ref="field"
      v-model="text"
      rows="1"
      :maxlength="MAX_TEXT"
      :aria-label="label"
      :placeholder="label"
      class="field-sizing-content max-h-32 min-h-9 min-w-0 flex-1 resize-none rounded-sm border border-line bg-surface px-2 py-1.5 text-sm placeholder:text-text-muted pointer-coarse:min-h-11 pointer-coarse:py-2 pointer-coarse:text-base"
      @keydown.enter="onEnter"
    />
    <button class="flex size-9 shrink-0 items-center justify-center rounded-sm hover:bg-raised disabled:opacity-40 pointer-coarse:size-11" :disabled="!ready" aria-label="Senden" title="Senden (Enter)">
      <SendIcon class="size-4" aria-hidden="true" />
    </button>
  </form>
</template>
