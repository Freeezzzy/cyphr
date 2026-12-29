<script setup lang="ts">
import { Download as DownloadIcon } from '@lucide/vue'

// Datei → Exportieren: the song or the current pattern as a WAV or MP3 file (see useExport).
const open = useState('exportOpen', () => false)
const { source, repeats, format, pattern, songBars, seconds, missing, preview, run } = useExport()

const dialog = ref<HTMLDialogElement>()
const busy = ref(false)
const message = ref('')

watch(open, (now) => {
  if (!now) return dialog.value?.close()
  if (!busy.value) message.value = ''
  if (!songBars.value) source.value = 'pattern'
  dialog.value?.showModal()
})
onBeforeUnmount(() => (open.value = false))

const tooLong = computed(() => seconds.value > MAX_EXPORT_SECONDS)
const duration = computed(() => {
  const total = Math.round(seconds.value)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
})

async function start() {
  busy.value = true
  message.value = ''
  // Lets the button show that it works before the computing starts.
  await new Promise(resolve => setTimeout(resolve, 50))
  try {
    await run()
    message.value = 'Fertig, die Datei liegt in deinen Downloads.'
  }
  catch (error) {
    console.error('Export failed:', error)
    message.value = error instanceof Error && /^(Nicht geladen|Hier klingt)/.test(error.message) ? error.message : 'Der Export hat nicht geklappt. Versuch es noch einmal.'
  }
  busy.value = false
}

const OPTION = 'flex min-h-11 cursor-pointer items-center gap-2 rounded-sm border px-3 py-2 has-checked:border-text has-checked:bg-raised has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-text has-disabled:cursor-default has-disabled:opacity-50 hover:bg-raised'
</script>

<template>
  <dialog
    ref="dialog"
    aria-labelledby="export-title"
    class="m-auto max-h-[calc(100dvh-1rem)] w-[min(100vw-2rem,32rem)] whitespace-normal rounded-sm border bg-device p-0 text-text shadow-edge backdrop:bg-black/70"
    @close="open = false"
  >
    <form class="flex flex-col gap-5 p-4 sm:p-6" @submit.prevent="start">
      <div class="flex items-start justify-between gap-4">
        <h2 id="export-title" class="font-display pt-1 text-4xl">
          Exportieren
        </h2>
        <button type="button" class="h-11 shrink-0 rounded-sm px-4 hover:bg-raised" @click="dialog?.close()">
          Schließen
        </button>
      </div>

      <fieldset :disabled="busy">
        <legend class="mb-2 text-sm text-text-muted">
          Was?
        </legend>
        <div class="grid grid-cols-2 gap-2">
          <label :class="OPTION">
            <input v-model="source" type="radio" name="export-source" value="song" class="sr-only" :disabled="!songBars">
            <span>Song</span>
          </label>
          <label :class="OPTION">
            <input v-model="source" type="radio" name="export-source" value="pattern" class="sr-only">
            <span class="truncate">Pattern „{{ pattern?.name }}“</span>
          </label>
        </div>
        <p v-if="!songBars" class="mt-2 text-sm text-text-muted">
          Die Playlist ist noch leer, deshalb gibt es keinen Song.
        </p>
      </fieldset>

      <fieldset v-if="source === 'pattern'" :disabled="busy">
        <legend class="mb-2 text-sm text-text-muted">
          Wie oft hintereinander?
        </legend>
        <div class="grid grid-cols-4 gap-2">
          <label v-for="times in [1, 2, 4, 8]" :key="times" :class="[OPTION, 'justify-center font-mono']">
            <input v-model="repeats" type="radio" name="export-repeats" :value="times" class="sr-only">{{ times }}×
          </label>
        </div>
      </fieldset>

      <fieldset :disabled="busy">
        <legend class="mb-2 text-sm text-text-muted">
          Format
        </legend>
        <div class="grid grid-cols-2 gap-2">
          <label :class="OPTION">
            <input v-model="format" type="radio" name="export-format" value="wav" class="sr-only">
            <span>WAV <span class="block text-xs text-text-muted">volle Qualität</span></span>
          </label>
          <label :class="OPTION">
            <input v-model="format" type="radio" name="export-format" value="mp3" class="sr-only">
            <span>MP3 <span class="block text-xs text-text-muted">klein, zum Verschicken</span></span>
          </label>
        </div>
      </fieldset>

      <div class="flex flex-col gap-1 text-sm">
        <p>
          Länge: <span class="font-mono">{{ duration }}</span> min
        </p>
        <p v-if="tooLong">
          Das ist zu lang, möglich sind höchstens 10 Minuten.
        </p>
        <p v-if="missing.length" class="text-text-muted">
          Für dich stumm und deshalb nicht dabei: {{ missing.join(', ') }}
        </p>
        <p v-if="preview" class="text-text-muted">
          Du hörst gerade Vorschläge mit, sie sind auch in der Datei.
        </p>
      </div>

      <button class="flex h-12 items-center justify-center gap-2 rounded-sm bg-text px-5 font-medium text-on-text hover:bg-text/85 disabled:opacity-50" :disabled="busy || tooLong">
        <DownloadIcon class="size-4" aria-hidden="true" />{{ busy ? 'Berechne …' : 'Exportieren' }}
      </button>
      <p class="min-h-5 text-sm" role="status">
        {{ message }}
      </p>
    </form>
  </dialog>
</template>
