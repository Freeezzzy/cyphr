<script setup lang="ts">
import { Plus as PlusIcon } from '@lucide/vue'
import type { Peer } from '~/types/live'

// The beat grid: one row per track, time from left to right. It is a WAI-ARIA grid:
// Tab enters it once, the arrow keys move between steps, Space or Enter sets and clears a step.
// Only the grid scrolls sideways on a narrow screen; the track names stay in place.
const { tracks } = useRoom()
const { addTrack } = useTrackDialog()
// The same limit as on the server: more rows than this no longer fit on a screen anyway.
const MAX_TRACKS = 16
const { peers, sendHover } = usePresence()

const focus = ref({ row: 0, step: 0 })

// Where the others point, per track and step. My own windows are not shown.
const hovers = computed(() => {
  const byTrack: Record<string, Record<number, Peer>> = {}
  for (const peer of Object.values(peers.value)) {
    if (peer.hover) (byTrack[peer.hover.trackId] ??= {})[peer.hover.start] = peer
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

function onKeydown(event: KeyboardEvent) {
  const move = MOVES[event.key]
  if (!move) return
  event.preventDefault()
  const row = Math.min(tracks.value.length - 1, Math.max(0, focus.value.row + move[0]))
  const steps = tracks.value[row]!.steps
  const step = Math.min(steps - 1, Math.max(0, focus.value.step + move[1]))
  focus.value = { row, step }
  document.querySelector<HTMLElement>(`[data-track="${tracks.value[row]!.id}"][data-step="${step}"]`)?.focus()
}

function onPointerOver(event: PointerEvent) {
  const cell = (event.target as HTMLElement).closest<HTMLElement>('[data-step]')
  if (cell) sendHover({ trackId: cell.dataset.track!, start: Number(cell.dataset.step) })
}
</script>

<template>
  <section class="flex flex-col gap-4 py-6">
    <p v-if="!hintSeen" class="px-4 text-sm text-text-muted">
      Tippe auf ein Feld, um einen Ton zu setzen, oder auf + vor einer Spur, um sie zu übernehmen. Alle im Raum sehen deine Änderungen sofort.
    </p>
    <div class="h-0.5 bg-raised" aria-hidden="true">
      <div data-loop-progress class="h-full origin-left bg-text" style="transform: scaleX(0)" />
    </div>
    <div class="overflow-x-auto px-4 pb-2">
      <div
        role="grid"
        aria-label="Beat-Raster"
        class="flex w-max flex-col gap-2"
        @keydown="onKeydown"
        @click="onClick"
        @pointerover="onPointerOver"
        @pointerleave="sendHover(null)"
      >
        <template v-for="(track, row) in tracks" :key="track.id">
          <TrackRow
            :track="track"
            :focused-step="focus.row === row ? focus.step : null"
            :hovers="hovers[track.id] ?? {}"
            @focus="start => (focus = { row, step: start })"
          />
          <SuggestionBar :track="track" />
        </template>
      </div>
    </div>
    <div class="flex items-center gap-3 px-4">
      <button
        class="flex h-11 items-center gap-2 rounded-sm border border-dashed border-line px-3 text-sm hover:bg-raised disabled:opacity-50"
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
    </div>
    <TrackDialog />
  </section>
</template>
