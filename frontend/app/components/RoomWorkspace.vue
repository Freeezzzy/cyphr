<script setup lang="ts">
import { useElementSize } from '@vueuse/core'
import type { WindowId } from '~/composables/useWindows'

// The workspace below the toolbar, as in FL Studio: the Playlist, the Channel Rack and the Piano Roll
// float on it as windows (see useWindows). The keys of the room are in useRoomKeys (F5, F6, F7 toggle
// the windows, Space plays, Ctrl+Z undoes …).
// A sound dragged in from the browser becomes a new track and brings the channel rack to the front.
const { tracks, addTrack } = useRoom()
const { soundName } = useSounds()
const { trackId } = useRoll()
const { frames, floating, coarse, area, top, show, arrange } = useWindows()

const root = ref<HTMLElement>()
const { width, height } = useElementSize(root)
watch([width, height], ([w, h]) => {
  if (!w || !h) return
  area.value = { width: w, height: h }
  if (!frames.value) arrange()
}, { immediate: true })

const rollTrack = computed(() => {
  const melodic = tracks.value.filter(track => isMelodic(track.sound))
  return melodic.find(track => track.id === trackId.value) ?? melodic[0]
})
// Below 1024 px only the top window, and always one.
const shown = (id: WindowId) => floating.value ? !!frames.value?.[id].open : top.value === id

useRoomKeys()
const { notice } = useUndo()

function onDragOver(event: DragEvent) {
  if (!event.dataTransfer?.types.includes(SOUND_DRAG) || tracks.value.length >= MAX_TRACKS) return
  event.preventDefault()
  event.dataTransfer.dropEffect = 'copy'
}

function onDrop(event: DragEvent) {
  const id = event.dataTransfer?.getData(SOUND_DRAG)
  if (!id || tracks.value.length >= MAX_TRACKS) return
  addTrack(soundName(id), id, DEFAULT_STEPS)
  show('rack')
}
</script>

<template>
  <div ref="root" class="relative isolate min-h-0 min-w-0 flex-1 overflow-hidden bg-surface" @dragover="onDragOver" @drop="onDrop">
    <template v-if="frames">
      <FloatingWindow v-if="shown('song')" id="song" title="Playlist">
        <SongPlaylist />
      </FloatingWindow>
      <FloatingWindow v-if="shown('rack')" id="rack" title="Channel Rack">
        <ChannelRack />
      </FloatingWindow>
      <FloatingWindow v-if="shown('roll')" id="roll" :title="rollTrack ? `Piano Roll – ${rollTrack.name}` : 'Piano Roll'">
        <PianoRoll />
      </FloatingWindow>
    </template>
    <p class="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center p-4 text-center text-sm text-text-muted">
      F5 Playlist · F6 Channel Rack · F7 Piano Roll
    </p>
    <p v-if="notice" role="status" class="pointer-events-none absolute bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-sm border bg-panel px-3 py-2 text-sm shadow-edge">
      {{ notice }}
    </p>
    <TouchHint v-if="coarse" />
    <TrackDialog />
    <ShortcutsDialog />
    <InviteDialog />
    <ExportDialog />
    <VersionsDialog />
  </div>
</template>
