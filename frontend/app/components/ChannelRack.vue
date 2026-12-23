<script setup lang="ts">
import { Plus as PlusIcon } from '@lucide/vue'
import type { Peer } from '~/types/live'

// The channel rack: one row per track of the pattern I work on, time from left to right.
// It is a WAI-ARIA grid: Tab enters it once, the arrow keys move between steps, Enter sets
// and clears a step (Space plays, see useRoomKeys). Pads are 32 px (44 px for fingers), set as --pad; the step counts line up in one
// column because every row's steps are as wide as the longest track's (--groups beats).
const { tracks } = useRoom()
const { addTrack } = useTrackDialog()
const { peers, sendHover } = usePresence()
const { current: pattern } = usePatterns()
const { focus, set, onKeydown } = useGridFocus(() => tracks.value[0]?.id ?? '')
const paint = usePaint()
const trackMenu = useTrackMenu()
const { coarse, compact } = useWindows()
const grid = ref<HTMLElement>()
// Fingers: a tap flips a step, resting and dragging does it to several, a swipe scrolls (see useTouch).
// With the eraser on, one finger wipes steps away at once and two fingers scroll.
const erasing = useRackEraser()
let wiped: Point | null = null
function wipe(at: Point) {
  paint.erase(at, wiped ?? at)
  wiped = { clientX: at.clientX, clientY: at.clientY }
}
// The browser does not scroll here with two fingers by itself, so the rack follows them.
let middle: Point = { clientX: 0, clientY: 0 }
function follow(to: Point) {
  grid.value?.closest('.overflow-auto')?.scrollBy(middle.clientX - to.clientX, middle.clientY - to.clientY)
  middle = to
}
const letGo = () => (paint.up(), (wiped = null))
useTouch(() => grid.value, {
  accepts: target => !!target.closest('[data-step]'),
  tap: at => (erasing.value ? paint.erase(at) : paint.start(at), letGo()),
  direct: () => erasing.value,
  hold: at => erasing.value ? wipe(at) : paint.start(at),
  move: at => wiped ? wipe(at) : paint.move(at),
  drop: letGo,
  pinch: { start: at => (middle = at), move: follow },
})
const { moveTrack } = useRoom()

// The keys of the channel rack while it is the active window (see useWindowKeys), as in FL:
// ↑/↓ select another channel, Alt+↑/↓ move the selected one, F2 renames it, Alt+Delete deletes it.
// In the grid the plain arrows move between the pads instead (onKeydown).
useWindowKeys('rack', (event) => {
  const list = tracks.value
  const at = list.findIndex(track => track.id === trackMenu.selected.value)
  const by = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0
  const selected = list[at]
  if (by && event.altKey && selected) moveTrack(selected.id, by)
  else if (by && !event.altKey && !event.ctrlKey && !event.metaKey && list.length) trackMenu.selected.value = list[at < 0 ? (by > 0 ? 0 : list.length - 1) : Math.min(list.length - 1, Math.max(0, at + by))]!.id
  else if (event.key === 'F2') trackMenu.renameSelected()
  else if ((event.key === 'Delete' || event.key === 'Backspace') && event.altKey && selected) trackMenu.remove(selected)
  else return
  event.preventDefault()
})

// The LED row runs as long as the longest track (at least one bar), in beats of four steps.
const groups = computed(() => Math.ceil(Math.max(16, ...tracks.value.map(track => track.steps)) / 4))

// Where the others point, per track and step, if they look at the same pattern. My own windows are not shown.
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

function onPointerOver(event: PointerEvent) {
  const cell = (event.target as HTMLElement).closest<HTMLElement>('[data-step]')
  if (cell) sendHover({ trackId: cell.dataset.track!, start: Number(cell.dataset.step) })
}
</script>

<template>
  <div class="flex min-h-full flex-col [--pad:2rem] pointer-coarse:[--pad:2.75rem]" :style="{ '--groups': groups }">
    <div class="flex-1 p-3 max-lg:pointer-coarse:py-1">
      <div class="flex w-max flex-col gap-1">
        <!-- LED row: beat numbers and one light per step; the playhead lights it (see useTransport). -->
        <div class="flex items-end gap-3" aria-hidden="true">
          <div class="sticky left-0 z-10 w-44 shrink-0 self-stretch bg-panel sm:w-52 sm:pointer-fine:w-72 lg:w-72" />
          <div class="flex gap-2">
            <div v-for="beat in groups" :key="beat" class="flex gap-0.5">
              <div v-for="i in 4" :key="i" class="flex w-(--pad) flex-col items-start gap-1">
                <span class="h-4 font-mono text-[10px]" :class="(beat - 1) % 4 === 0 ? 'text-text' : 'text-text-muted'">
                  {{ i === 1 ? `${Math.floor((beat - 1) / 4) + 1}.${((beat - 1) % 4) + 1}` : '' }}
                </span>
                <span :data-ruler-step="(beat - 1) * 4 + i - 1" class="h-1 w-full rounded-full bg-led-off data-now:bg-led data-now:shadow-[0_0_8px_var(--led)]" />
              </div>
            </div>
          </div>
        </div>
        <div
          ref="grid"
          role="grid"
          aria-label="Channel Rack"
          class="flex touch-pan-x touch-pan-y select-none flex-col gap-1 [-webkit-touch-callout:none]"
          @keydown="onKeydown"
          @click="onClick"
          @pointerdown="paint.down"
          @pointermove="paint.move"
          @pointerup="paint.up"
          @pointercancel="paint.up"
          @contextmenu.prevent
          @pointerover="onPointerOver"
          @pointerleave="sendHover(null)"
        >
          <template v-for="track in tracks" :key="track.id">
            <TrackRow
              :track="track"
              :focused-step="focus.lane === track.id ? focus.step : null"
              :hovers="hovers[track.id] ?? {}"
              @focus="start => set(track.id, start)"
            />
            <SuggestionBar :track="track" />
          </template>
        </div>
      </div>
    </div>
    <!-- On a phone this button sits in the title bar, so the rows have the whole height. -->
    <Teleport v-if="compact" defer to="#tools-rack">
      <button class="flex h-11 shrink-0 items-center gap-1.5 rounded-sm px-2.5 text-sm hover:bg-raised disabled:opacity-50" :disabled="tracks.length >= MAX_TRACKS" aria-label="Spur hinzufügen" @click="addTrack">
        <PlusIcon class="size-4" aria-hidden="true" />Spur
      </button>
      <RackEraser />
    </Teleport>
    <div v-else class="sticky bottom-0 left-0 flex flex-wrap items-center gap-x-4 gap-y-2 border-t bg-panel px-3 py-2">
      <button
        class="flex h-9 items-center gap-2 rounded-sm border border-dashed border-line px-3 text-sm hover:bg-raised disabled:opacity-50 pointer-coarse:h-11"
        :disabled="tracks.length >= MAX_TRACKS"
        @click="addTrack"
      >
        <PlusIcon class="size-4" aria-hidden="true" />
        Spur hinzufügen
      </button>
      <RackEraser v-if="coarse" />
      <p v-if="tracks.length >= MAX_TRACKS" class="text-sm text-text-muted">
        Mehr als {{ MAX_TRACKS }} Spuren gehen nicht.
      </p>
      <p v-else-if="!hintSeen && !coarse" class="max-w-[65ch] text-sm text-text-muted">
        Klick auf ein Pad setzt einen Ton, Ziehen malt mehrere, Rechtsklick löscht. + vor einer Spur übernimmt sie. Sounds aus dem Browser ziehst du hier hinein. Alle im Raum sehen es sofort.
      </p>
    </div>
    <TrackMenu />
  </div>
</template>
