<script setup lang="ts">
import { LoaderCircle as LoadingIcon, Upload as UploadIcon } from '@lucide/vue'

// Uploading a sound to the room, with the messages that say what to do when it does not work.
// Used in the sound browser and in the track dialog.
const emit = defineEmits<{ uploaded: [id: string] }>()
const { upload } = useSounds()

const busy = ref(false)
const error = ref('')

async function onFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  busy.value = true
  error.value = ''
  try {
    emit('uploaded', (await upload(file)).id)
  }
  catch (failure) {
    error.value = (failure as Error).message
  }
  finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <label class="flex min-h-11 cursor-pointer items-center gap-3 rounded-sm border border-dashed border-line px-3 py-2 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-text hover:bg-raised" :class="busy && 'pointer-events-none opacity-60'">
      <input type="file" accept="audio/*" class="sr-only" :disabled="busy" @change="onFile">
      <LoadingIcon v-if="busy" class="size-4 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden="true" />
      <UploadIcon v-else class="size-4 shrink-0" aria-hidden="true" />
      <span class="flex flex-col">
        <span class="text-sm">{{ busy ? 'Lade hoch …' : 'Eigenen Sound hochladen' }}</span>
        <span class="text-xs text-text-muted">WAV, MP3, OGG oder M4A · bis 50&nbsp;MB und 3&nbsp;min</span>
      </span>
    </label>
    <p v-if="error" class="text-sm text-destructive" role="alert">
      {{ error }}
    </p>
  </div>
</template>
