<script setup lang="ts">
import { Play as PlayIcon, Square as StopIcon, Trash2 as TrashIcon } from '@lucide/vue'
import type { Version } from '~/types/room'

// Datei → Versionen: save the beat as it is now under a name, listen to earlier ones (only for me),
// and bring one back for everyone. What it was before is saved automatically then.
const open = useState('versionsOpen', () => false)
const { versions, load, save, content, restore, remove, mayRemove, nameOf } = useVersions()
const { playing, play, stop } = useVersionPlayer()
const { following } = useTransport()

const dialog = ref<HTMLDialogElement>()
const name = ref('')
const message = ref('')
const busy = ref(false)
const BUTTON = 'flex h-9 items-center justify-center gap-2 rounded-sm border border-line px-3 text-sm hover:bg-raised disabled:opacity-50 disabled:hover:bg-transparent pointer-coarse:h-11'

watch(open, (now) => {
  if (!now) {
    stop()
    return dialog.value?.close()
  }
  name.value = message.value = ''
  dialog.value?.showModal()
  attempt(load, 'Die Versionen konnten nicht geladen werden. Schließ das Fenster und versuch es noch einmal.')
})
// Someone starts playing for everyone: that goes first.
watch(following, now => now !== null && stop())
onBeforeUnmount(() => {
  stop()
  open.value = false
})

const label = (version: Version) => version.automatic ? 'Vor dem Zurückholen' : version.name
const when = (version: Version) => new Date(version.createdAt).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

// Runs one action at a time; full: what a 409 from the server means here.
async function attempt(action: () => Promise<unknown>, failed: string, full = failed) {
  busy.value = true
  message.value = ''
  try {
    await action()
    return true
  }
  catch (error) {
    message.value = (error as { statusCode?: number }).statusCode === 409 ? full : failed
    return false
  }
  finally {
    busy.value = false
  }
}

async function onSave() {
  const wanted = name.value.trim()
  if (!wanted || !await attempt(() => save(wanted), 'Speichern hat nicht geklappt. Versuch es gleich noch einmal.', 'Mehr als 30 Versionen passen nicht in einen Raum. Lösch zuerst eine alte.')) return
  message.value = `„${wanted}“ ist gespeichert.`
  name.value = ''
}

function onPlay(version: Version) {
  if (playing.value === version.id) return stop()
  attempt(async () => play(version.id, await content(version.id)), 'Diese Version konnte nicht geladen werden. Versuch es gleich noch einmal.')
}

async function onRestore(version: Version) {
  if (!window.confirm(`„${label(version)}“ von ${when(version)} zurückholen?\n\nDer Beat ändert sich für alle im Raum. Was erst danach dazukam, verschwindet, auch Kommentare und Vorschläge daran. Der jetzige Beat wird vorher als Version gesichert, diese Kommentare und Vorschläge nicht.`)) return
  stop()
  if (await attempt(() => restore(version.id), 'Zurückholen hat nicht geklappt, der Beat ist unverändert.', 'Gerade holt schon jemand eine Version zurück. Versuch es gleich noch einmal.')) open.value = false
}

function onRemove(version: Version) {
  if (!window.confirm(`Version „${label(version)}“ löschen? Das lässt sich nicht rückgängig machen.`)) return
  if (playing.value === version.id) stop()
  attempt(() => remove(version.id), 'Löschen hat nicht geklappt. Versuch es gleich noch einmal.')
}
</script>

<template>
  <dialog
    ref="dialog"
    aria-labelledby="versions-title"
    class="m-auto max-h-[calc(100dvh-1rem)] w-[min(100vw-2rem,40rem)] whitespace-normal rounded-sm border bg-device p-0 text-text shadow-edge backdrop:bg-black/70"
    @close="open = false"
  >
    <div class="flex flex-col gap-5 p-4 sm:p-6">
      <div class="flex items-start justify-between gap-4">
        <h2 id="versions-title" class="font-display pt-1 text-4xl">
          Versionen
        </h2>
        <button class="h-11 shrink-0 rounded-sm px-4 hover:bg-raised" @click="dialog?.close()">
          Schließen
        </button>
      </div>
      <form class="flex flex-col gap-2" @submit.prevent="onSave">
        <label for="version-name" class="text-sm text-text-muted">Den Beat speichern, wie er jetzt ist</label>
        <div class="flex flex-wrap gap-2">
          <input id="version-name" v-model="name" required maxlength="60" autocomplete="off" placeholder="z. B. Drop fertig" class="h-11 min-w-0 flex-[1_1_14rem] rounded-sm border border-line bg-surface px-3">
          <button class="h-11 rounded-sm bg-text px-5 font-medium text-on-text hover:bg-text/85 disabled:opacity-50" :disabled="busy">
            Speichern
          </button>
        </div>
      </form>
      <p class="min-h-5 text-sm" role="status">
        {{ message }}
      </p>
      <p v-if="versions?.length === 0" class="text-sm text-text-muted">
        Noch keine Versionen. Speichere eine, bevor du etwas Größeres ausprobierst.
      </p>
      <ul v-else-if="versions" class="flex flex-col border-t">
        <li v-for="version in versions" :key="version.id" class="flex flex-wrap items-center gap-x-4 gap-y-2 border-b py-3">
          <div class="min-w-0 flex-[1_1_14rem]">
            <p class="font-medium wrap-anywhere" :class="version.automatic && 'text-text-muted'">
              {{ label(version) }}
            </p>
            <p class="text-xs text-text-muted">
              {{ nameOf(version.userId) }} · {{ when(version) }} · {{ version.bpm }}&nbsp;BPM · {{ version.tracks }}&nbsp;{{ version.tracks === 1 ? 'Spur' : 'Spuren' }} · {{ version.patterns }}&nbsp;{{ version.patterns === 1 ? 'Pattern' : 'Patterns' }}
            </p>
          </div>
          <div class="flex gap-2">
            <button :class="BUTTON" :disabled="busy || following !== null" :title="following !== null ? 'Gerade läuft die Musik für alle' : 'Nur du hörst es'" :aria-label="`${label(version)} ${playing === version.id ? 'stoppen' : 'anhören'}`" @click="onPlay(version)">
              <StopIcon v-if="playing === version.id" class="size-4" aria-hidden="true" /><PlayIcon v-else class="size-4" aria-hidden="true" />{{ playing === version.id ? 'Stopp' : 'Anhören' }}
            </button>
            <button :class="BUTTON" :disabled="busy" :aria-label="`${label(version)} zurückholen`" @click="onRestore(version)">
              Zurückholen
            </button>
            <button v-if="mayRemove(version)" class="flex size-9 items-center justify-center rounded-sm text-text-muted hover:bg-raised hover:text-text disabled:opacity-50 pointer-coarse:size-11" :disabled="busy" :aria-label="`${label(version)} löschen`" title="Löschen" @click="onRemove(version)">
              <TrashIcon class="size-4" aria-hidden="true" />
            </button>
          </div>
        </li>
      </ul>
    </div>
  </dialog>
</template>
