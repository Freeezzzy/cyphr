<script setup lang="ts">
// Adding a track (name, sound, length) or choosing a new sound for my track. One native <dialog>
// for both: it keeps the focus inside, closes on Escape and makes the page behind it inert.
const { target, close } = useTrackDialog()
const { tracks, addTrack, setSound } = useRoom()
const { soundName } = useSounds()

const LENGTHS = [8, 12, 16, 32]
const dialog = ref<HTMLDialogElement>()
const name = ref('')
const sound = ref('kick')
const steps = ref(16)
// Until someone types a name, the name follows the chosen sound.
const named = ref(false)

const track = computed(() => tracks.value.find(t => t.id === target.value?.trackId))
const adding = computed(() => target.value?.trackId === null)

watch(target, (now) => {
  if (!now) return dialog.value?.close()
  sound.value = track.value?.sound ?? 'kick'
  name.value = soundName(sound.value)
  named.value = false
  steps.value = 16
  dialog.value?.showModal()
})

watch(sound, (id) => {
  if (adding.value && !named.value) name.value = soundName(id)
})

function submit() {
  if (adding.value) {
    if (!name.value.trim()) return
    addTrack(name.value.trim(), sound.value, steps.value)
  }
  else if (track.value && sound.value !== track.value.sound) setSound(track.value.id, sound.value)
  close()
}
</script>

<template>
  <dialog
    ref="dialog"
    aria-labelledby="track-dialog-title"
    class="m-auto w-[min(100vw-2rem,40rem)] rounded-sm border bg-device p-0 text-text shadow-edge backdrop:bg-black/70"
    @close="close"
  >
    <form v-if="target" class="flex flex-col gap-6 p-4 sm:p-6" @submit.prevent="submit">
      <h2 id="track-dialog-title" class="font-display pt-1 text-4xl">
        {{ adding ? 'Neue Spur' : `Sound für ${track?.name}` }}
      </h2>
      <div v-if="adding" class="flex flex-col gap-6 sm:flex-row">
        <label class="flex flex-1 flex-col gap-2">
          <span class="text-sm text-text-muted">Name</span>
          <input v-model="name" required maxlength="24" class="h-11 rounded-sm border border-line bg-surface px-3" @input="named = true">
        </label>
        <fieldset class="flex flex-col gap-2">
          <legend class="mb-2 text-sm text-text-muted">
            Länge in Steps
          </legend>
          <div class="flex gap-1">
            <label
              v-for="length in LENGTHS"
              :key="length"
              class="flex size-11 cursor-pointer items-center justify-center rounded-sm border font-mono text-sm tabular-nums has-checked:border-text has-checked:bg-raised has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-text hover:bg-raised"
            >
              <input v-model="steps" type="radio" name="steps" :value="length" class="sr-only">
              {{ length }}
            </label>
          </div>
        </fieldset>
      </div>
      <SoundPicker v-model="sound" />
      <div class="flex justify-end gap-2">
        <button type="button" class="h-11 rounded-sm px-4 hover:bg-raised" @click="close">
          Abbrechen
        </button>
        <button type="submit" class="h-11 whitespace-nowrap rounded-sm bg-text px-5 font-medium text-on-text hover:bg-text/85">
          {{ adding ? 'Spur anlegen' : 'Sound übernehmen' }}
        </button>
      </div>
    </form>
  </dialog>
</template>
