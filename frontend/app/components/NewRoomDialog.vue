<script setup lang="ts">
import { LoaderCircle as LoadingIcon, Play as PlayIcon, Square as StopIcon } from '@lucide/vue'
import type { Template } from '~/types/room'

// Creating a room: a name and a drum style to start from. A native <dialog> as a modal
// keeps the focus inside, closes on Escape and makes the page behind it inert, without extra code.
const emit = defineEmits<{ create: [name: string, templateId: string] }>()
const { loadTemplates } = useRooms()
const { playing, loading, play, stop } = usePreviewPlayer()

const dialog = ref<HTMLDialogElement>()
const templates = ref<Template[]>([])
const name = ref('')
const templateId = ref('empty')
const busy = ref(false)

// The suggested name carries the style, e.g. "Neuer Raum – Trance". A name someone typed stays.
const suggestion = (id: string) => id === 'empty' ? 'Neuer Raum' : `Neuer Raum – ${templates.value.find(template => template.id === id)?.name}`
watch(templateId, (now, before) => {
  if (!name.value.trim() || name.value === suggestion(before)) name.value = suggestion(now)
}, { flush: 'sync' })

async function show() {
  templateId.value = 'empty'
  name.value = suggestion('empty')
  busy.value = false
  dialog.value?.showModal()
  if (!templates.value.length) templates.value = await loadTemplates()
}

function submit() {
  if (!name.value.trim() || busy.value) return
  stop()
  busy.value = true
  emit('create', name.value.trim(), templateId.value)
}

// Listening does not choose the style: that stays the click on the card.
function onListen(template: Template) {
  if (playing.value === template.id) stop()
  else play(template.id, templateContent(template))
}
onBeforeUnmount(stop)

defineExpose({ show, close: () => dialog.value?.close() })
</script>

<template>
  <dialog
    ref="dialog"
    aria-labelledby="new-room-title"
    class="m-auto w-[min(100vw-2rem,56rem)] rounded-sm border bg-device p-0 text-text shadow-edge backdrop:bg-black/70"
    @close="stop"
  >
    <form class="flex flex-col gap-6 p-6" @submit.prevent="submit">
      <h2 id="new-room-title" class="font-display pt-1 text-4xl">
        Neuen Raum anlegen
      </h2>
      <label class="flex flex-col gap-2">
        <span class="text-sm text-text-muted">Name</span>
        <input v-model="name" required maxlength="60" class="h-11 rounded-sm border border-line bg-surface px-3">
      </label>
      <fieldset class="flex flex-col gap-2">
        <legend class="mb-2 text-sm text-text-muted">
          Womit soll der Beat starten?
        </legend>
        <p v-if="!templates.length" class="text-sm text-text-muted" role="status">
          Lade Stile …
        </p>
        <div class="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2 sm:grid-cols-4 lg:grid-cols-5">
          <div v-for="template in templates" :key="template.id" class="relative">
            <label class="flex h-full cursor-pointer flex-col gap-3 rounded-sm border px-2 py-3 has-checked:border-text has-checked:bg-raised has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-text hover:bg-raised sm:px-3">
              <input v-model="templateId" type="radio" name="template" :value="template.id" class="sr-only">
              <span class="flex flex-wrap items-baseline justify-between gap-x-1">
                <span class="whitespace-nowrap font-medium">{{ template.name }}</span>
                <span class="whitespace-nowrap font-mono text-xs tabular-nums text-text-muted">{{ template.bpm }} BPM</span>
              </span>
              <TemplatePreview :template="template" />
            </label>
            <button
              v-if="template.tracks.some(track => track.notes.length)"
              type="button"
              class="absolute bottom-0 right-0 flex size-9 items-center justify-center rounded-sm hover:text-text pointer-coarse:size-11"
              :class="playing === template.id ? 'text-text' : 'text-text-muted'"
              :title="playing === template.id ? 'Stopp' : 'Anhören'"
              :aria-label="`${template.name} ${playing === template.id ? 'stoppen' : 'anhören'}`"
              @click="onListen(template)"
            >
              <LoadingIcon v-if="playing === template.id && loading" class="size-4 motion-safe:animate-spin" aria-hidden="true" /><StopIcon v-else-if="playing === template.id" class="size-4 fill-current" aria-hidden="true" /><PlayIcon v-else class="size-4 fill-current" aria-hidden="true" />
            </button>
          </div>
        </div>
      </fieldset>
      <div class="flex justify-end gap-2">
        <button type="button" class="h-11 rounded-sm px-4 hover:bg-raised" @click="dialog?.close()">
          Abbrechen
        </button>
        <button type="submit" class="h-11 rounded-sm bg-text px-5 font-medium text-on-text hover:bg-text/85 disabled:opacity-50" :disabled="busy">
          {{ busy ? 'Lege an …' : 'Raum anlegen' }}
        </button>
      </div>
    </form>
  </dialog>
</template>
