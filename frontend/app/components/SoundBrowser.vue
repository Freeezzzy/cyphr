<script setup lang="ts">
import { AudioLines as SampleIcon, Drum as DrumIcon, Piano as PianoIcon, Plus as PlusIcon } from '@lucide/vue'
import { sampleStatus } from '~/audio/samples'

// The sound browser on the left, as in a DAW: every sound the room can use, in groups.
// A click plays the sound once; + or dragging it into the channel rack adds it as a new track.
const { sounds, soundName } = useSounds()
const { tracks, addTrack } = useRoom()
const { audition } = useTransport()
const { show } = useWindows()

const full = computed(() => tracks.value.length >= MAX_TRACKS)
const groups = computed(() => [
  { label: 'Drums', icon: DrumIcon, items: STOCK_SOUNDS.filter(sound => !sound.melodic) },
  { label: 'Instrumente', icon: PianoIcon, items: STOCK_SOUNDS.filter(sound => sound.melodic) },
  { label: 'Rock-Schlagzeug', icon: DrumIcon, items: ROCK_KIT },
  { label: 'Club-Drums', icon: DrumIcon, items: CLUB_DRUMS },
  { label: 'Hochgeladen', icon: SampleIcon, items: sounds.value },
].filter(group => group.items.length))

function play(id: string) {
  if (sampleStatus.get(id) !== 'loading') audition(id)
}

function add(id: string) {
  if (full.value) return
  addTrack(soundName(id), id, DEFAULT_STEPS)
  show('rack')
}

function onDragStart(event: DragEvent, id: string) {
  event.dataTransfer?.setData(SOUND_DRAG, id)
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'copy'
}
</script>

<template>
  <nav aria-label="Sounds" class="shrink-0 flex-col overflow-y-auto bg-panel">
    <section v-for="group in groups" :key="group.label" class="border-b py-1">
      <h2 class="silk flex h-8 items-center gap-2 px-3 text-text-muted">
        <component :is="group.icon" class="size-3.5" aria-hidden="true" />
        {{ group.label }}
      </h2>
      <ul>
        <li v-for="sound in group.items" :key="sound.id" class="group flex items-center hover:bg-raised" draggable="true" @dragstart="onDragStart($event, sound.id)">
          <button class="flex h-8 min-w-0 flex-1 items-center gap-2 pl-8 pr-2 text-left text-sm pointer-coarse:h-11" :title="`${sound.name} anhören`" @click="play(sound.id)">
            <span class="min-w-0 flex-1 truncate">{{ sound.name }}</span>
            <span v-if="sampleStatus.get(sound.id) === 'loading'" class="text-xs text-text-muted">lädt …</span>
            <span class="sr-only">anhören</span>
          </button>
          <button
            class="flex size-8 shrink-0 items-center justify-center rounded-sm text-text-muted hover:bg-surface hover:text-text disabled:opacity-40 pointer-coarse:size-11"
            :disabled="full"
            :aria-label="`${sound.name} als Spur hinzufügen`"
            :title="full ? `Mehr als ${MAX_TRACKS} Spuren gehen nicht` : 'Als Spur hinzufügen (oder ins Channel Rack ziehen)'"
            @click="add(sound.id)"
          >
            <PlusIcon class="size-4" aria-hidden="true" />
          </button>
        </li>
      </ul>
    </section>
    <div class="p-2">
      <SoundUpload @uploaded="play" />
    </div>
  </nav>
</template>
