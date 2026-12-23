<script setup lang="ts">
import { Library as BrowserIcon } from '@lucide/vue'

// The window that fills the room below the toolbar. Its tabs switch what it shows, as the window
// buttons in a DAW: the channel rack, the piano roll or the playlist. It scrolls itself.
// A sound dragged in from the sound browser becomes a new track.
const { tracks, addTrack } = useRoom()
const { soundName } = useSounds()
const view = useRoomView()
const VIEWS = [{ id: 'rack', label: 'Channel Rack' }, { id: 'roll', label: 'Piano Roll' }, { id: 'song', label: 'Playlist' }] as const
// Below lg the sound browser is opened over the window (see pages/rooms/[id].vue).
const browserOpen = useState('browserOpen', () => false)

function onDragOver(event: DragEvent) {
  if (!event.dataTransfer?.types.includes(SOUND_DRAG) || tracks.value.length >= MAX_TRACKS) return
  event.preventDefault()
  event.dataTransfer.dropEffect = 'copy'
}

function onDrop(event: DragEvent) {
  const id = event.dataTransfer?.getData(SOUND_DRAG)
  if (!id || tracks.value.length >= MAX_TRACKS) return
  addTrack(soundName(id), id, DEFAULT_STEPS)
  if (view.value === 'song') view.value = 'rack'
}
</script>

<template>
  <section class="flex min-h-0 min-w-0 flex-1 flex-col bg-panel">
    <div class="flex h-10 shrink-0 items-end gap-0.5 border-b bg-titlebar px-2">
      <button
        class="mb-0.5 mr-1 flex size-9 items-center justify-center self-center rounded-sm hover:bg-raised aria-expanded:bg-raised lg:hidden"
        :aria-expanded="browserOpen"
        aria-label="Sounds"
        title="Sounds"
        @click="browserOpen = !browserOpen"
      >
        <BrowserIcon class="size-4" aria-hidden="true" />
      </button>
      <div role="tablist" aria-label="Fenster" class="flex h-full items-end gap-0.5">
        <button
          v-for="tab in VIEWS"
          :key="tab.id"
          role="tab"
          :aria-selected="view === tab.id"
          class="silk -mb-px h-9 rounded-t-sm border border-transparent px-3 text-text-muted hover:text-text aria-selected:border-border aria-selected:border-b-panel aria-selected:bg-panel aria-selected:text-text"
          @click="view = tab.id"
        >
          {{ tab.label }}
        </button>
      </div>
    </div>
    <div class="min-h-0 flex-1 overflow-auto" @dragover="onDragOver" @drop="onDrop">
      <SongPlaylist v-if="view === 'song'" />
      <PianoRoll v-else-if="view === 'roll'" />
      <ChannelRack v-else />
    </div>
    <TrackDialog />
  </section>
</template>
