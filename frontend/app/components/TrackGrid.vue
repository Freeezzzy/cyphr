<script setup lang="ts">
import { Library as BrowserIcon, Plus as PlusIcon } from '@lucide/vue'
import type { Peer } from '~/types/live'

// The beat grid: one row per track, time from left to right. It is a WAI-ARIA grid:
// Tab enters it once, the arrow keys move between steps, Space or Enter sets and clears a step.
// The window fills the room below the toolbar and scrolls itself; the track names stay in place.
const { tracks, addTrack: addSoundTrack } = useRoom()
const { soundName } = useSounds()
const browserOpen = useState('browserOpen', () => false)
const { addTrack } = useTrackDialog()
// Which view I look at: the channel rack (the pattern I am working on) or the playlist (the song). Mine alone.
const VIEWS = [{ id: 'rack', label: 'Channel Rack' }, { id: 'song', label: 'Playlist' }] as const
const view = useState<'rack' | 'song'>('roomView', () => 'rack')

// The LED row runs as long as the longest track (at least one bar), in beats of four steps.
const rulerBeats = computed(() => Math.ceil(Math.max(16, ...tracks.value.map(track => track.steps)) / 4))
const { peers, sendHover } = usePresence()

// Which pad can be reached with Tab. A lane is a track, or one pitch of an opened piano roll.
const focusState = ref({ lane: '', step: 0 })
const focus = computed(() => ({ lane: focusState.value.lane || tracks.value[0]?.id || '', step: focusState.value.step }))
const { open: rollOpen } = useRoll()

// Where the others point, per track and step, if they look at the same pattern. My own windows are not shown.
const { current: pattern } = usePatterns()
const hovers = computed(() => {
  const byTrack: Record<string, Record<number, Peer>> = {}
  for (const peer of Object.values(peers.value)) {
    if (peer.hover && peer.patternId === pattern.value) (byTrack[peer.hover.trackId] ??= {})[peer.hover.start] = peer
  }
  return byTrack
})

// The hint disappears for good after my first step.
const HINT_KEY = 'cyphr-hint-seen'
const hintSeen = ref(import.meta.client && localStorage.getItem(HINT_KEY) === '1')

function onClick(event: MouseEvent) {
  if (hintSeen.value || !(event.target as HTMLElement).closest('[data-step]')) return
  hintSeen.value = true
  localStorage.setItem(HINT_KEY, '1')
}

const MOVES: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }

// The lanes are read from the page in their order, so opened piano rolls are simply more lanes.
function onKeydown(event: KeyboardEvent) {
  const move = MOVES[event.key]
  if (!move) return
  event.preventDefault()
  const grid = event.currentTarget as HTMLElement
  const lanes = [...new Set([...grid.querySelectorAll<HTMLElement>('[data-lane]')].map(pad => pad.dataset.lane!))]
  const lane = lanes[Math.min(lanes.length - 1, Math.max(0, lanes.indexOf(focus.value.lane) + move[0]))]!
  const steps = grid.querySelectorAll(`[data-lane="${lane}"]`).length
  const step = Math.min(steps - 1, Math.max(0, focus.value.step + move[1]))
  focusState.value = { lane, step }
  grid.querySelector<HTMLElement>(`[data-lane="${lane}"][data-step="${step}"]`)?.focus()
}

// A sound dragged in from the sound browser becomes a new track.
function onDragOver(event: DragEvent) {
  if (!event.dataTransfer?.types.includes(SOUND_DRAG) || tracks.value.length >= MAX_TRACKS) return
  event.preventDefault()
  event.dataTransfer.dropEffect = 'copy'
}

function onDrop(event: DragEvent) {
  const id = event.dataTransfer?.getData(SOUND_DRAG)
  if (id && tracks.value.length < MAX_TRACKS) addSoundTrack(soundName(id), id, DEFAULT_STEPS)
}

function onPointerOver(event: PointerEvent) {
  const cell = (event.target as HTMLElement).closest<HTMLElement>('[data-step]')
  if (cell) sendHover({ trackId: cell.dataset.track!, start: Number(cell.dataset.step) })
}
</script>

<template>
  <section class="flex min-h-0 min-w-0 flex-1 flex-col bg-panel">
    <!-- The window's title bar: its tabs switch what the window shows, as the window buttons in a DAW. -->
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
      <div v-else class="p-3">
        <div class="flex w-max flex-col gap-2">
          <!-- LED row: beat numbers and one light per step; the playhead lights it (see useTransport). -->
          <div class="flex items-end gap-4" aria-hidden="true">
            <div class="sticky left-0 z-10 w-36 shrink-0 self-stretch bg-device sm:w-52" />
            <div class="flex gap-4">
              <div v-for="beat in rulerBeats" :key="beat" class="flex gap-1">
                <div v-for="i in 4" :key="i" class="flex w-11 flex-col items-center gap-1.5">
                  <span class="silk h-4" :class="(beat - 1) % 4 === 0 ? 'text-text' : 'text-text-muted'">
                    {{ i === 1 ? ((beat - 1) % 4) + 1 : '' }}
                  </span>
                  <span :data-ruler-step="(beat - 1) * 4 + i - 1" class="h-1.5 w-full rounded-full bg-led-off data-now:bg-led data-now:shadow-[0_0_10px_var(--led)]" />
                </div>
              </div>
            </div>
          </div>
          <div
            role="grid"
            aria-label="Beat-Raster"
            class="flex flex-col gap-2"
            @keydown="onKeydown"
            @click="onClick"
            @pointerover="onPointerOver"
            @pointerleave="sendHover(null)"
          >
            <template v-for="track in tracks" :key="track.id">
              <TrackRow
                :track="track"
                :focused-step="focus.lane === track.id ? focus.step : null"
                :hovers="hovers[track.id] ?? {}"
                @focus="start => (focusState = { lane: track.id, step: start })"
              />
              <PianoRoll
                v-if="rollOpen[track.id] && isMelodic(track.sound)"
                :track="track"
                :focus="focus"
                @focus="(lane, start) => (focusState = { lane, step: start })"
              />
              <SuggestionBar :track="track" />
            </template>
          </div>
        </div>
      </div>
    </div>
    <div v-if="view === 'rack'" class="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-t px-3 py-2">
      <button
        class="silk flex h-11 items-center gap-2 rounded-sm border-2 border-dashed border-line px-3 hover:bg-raised disabled:opacity-50"
        :disabled="tracks.length >= MAX_TRACKS"
        @click="addTrack"
      >
        <PlusIcon class="size-4" aria-hidden="true" />
        Spur
        <span class="sr-only">hinzufügen</span>
      </button>
      <p v-if="tracks.length >= MAX_TRACKS" class="text-sm text-text-muted">
        Mehr als {{ MAX_TRACKS }} Spuren gehen nicht.
      </p>
      <p v-else-if="!hintSeen" class="max-w-[65ch] text-sm text-text-muted">
        Tippe auf ein Pad, um einen Ton zu setzen, oder auf + vor einer Spur, um sie zu übernehmen. Alle im Raum sehen es sofort.
      </p>
    </div>
    <TrackDialog />
  </section>
</template>
