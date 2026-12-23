<script setup lang="ts">
import type { Clip } from '~/types/room'

// The song: lanes from top to bottom, bars from left to right. A click on an empty spot places
// the pattern I am working on; a clip can be dragged, removed with a right click or a long press,
// and a click on it opens its pattern. With the keyboard: arrows move a clip, Delete removes it.
// Each clip has the color of whoever placed it. The playlist grows with the song; the bar numbers
// and the lane names stay in view while it scrolls.
const BAR = 48
const LANE = 44
const LONG_PRESS = 600

const { clips, lanes, bars, songBars, barsOf, place, move, remove } = usePlaylist()
const { patterns, current, select } = usePatterns()
const { room } = useRoom()

const nameOf = (patternId: string) => patterns.value.find(p => p.id === patternId)?.name ?? ''
const colorOf = (userId?: string) => personColor(room.value?.members.find(member => member.id === userId)?.colorIndex ?? -1)

// While a clip is dragged, it is drawn where it would land; it is only sent on letting go.
const drag = ref<{ clip: Clip; x: number; y: number; lane: number; bar: number; moved: boolean } | null>(null)
let pressTimer: ReturnType<typeof setTimeout> | undefined
const at = (clip: Clip) => (drag.value?.clip.id === clip.id ? drag.value : clip)

function onCanvas(event: MouseEvent) {
  if (event.target !== event.currentTarget || !current.value) return
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  place(current.value, Math.floor((event.clientY - rect.top) / LANE), Math.floor((event.clientX - rect.left) / BAR))
}

function onDown(event: PointerEvent, clip: Clip) {
  if (event.button !== 0) return
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  drag.value = { clip, x: event.clientX, y: event.clientY, lane: clip.lane, bar: clip.bar, moved: false }
  pressTimer = setTimeout(() => {
    if (drag.value && !drag.value.moved) remove(clip.id)
    drag.value = null
  }, LONG_PRESS)
}

function onMove(event: PointerEvent) {
  const d = drag.value
  if (!d) return
  const bar = Math.max(0, d.clip.bar + Math.round((event.clientX - d.x) / BAR))
  const lane = Math.max(0, d.clip.lane + Math.round((event.clientY - d.y) / LANE))
  if (bar === d.bar && lane === d.lane) return
  clearTimeout(pressTimer)
  drag.value = { ...d, bar, lane, moved: true }
}

function onUp() {
  clearTimeout(pressTimer)
  const d = drag.value
  drag.value = null
  if (!d) return
  if (d.moved) move(d.clip, d.lane, d.bar)
  else select(d.clip.patternId)
}

const KEYS: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }
function onKey(event: KeyboardEvent, clip: Clip) {
  const step = KEYS[event.key]
  if (step) move(clip, clip.lane + step[0], clip.bar + step[1])
  else if (event.key === 'Delete' || event.key === 'Backspace') remove(clip.id)
  else if (event.key === 'Enter') select(clip.patternId)
  else return
  event.preventDefault()
}
</script>

<template>
  <div class="w-max min-w-full">
    <div class="sticky top-0 z-30 h-12 border-b bg-panel">
      <div class="sticky left-0 flex h-full w-max items-center gap-4 whitespace-nowrap px-3 text-sm">
        <button class="h-9 shrink-0 rounded-sm border border-line px-3 hover:bg-raised pointer-coarse:h-11" @click="place(current, 0, songBars)">
          „{{ nameOf(current) }}“ ans Songende setzen
        </button>
        <p class="hidden text-text-muted sm:block">
          Klick ins Raster setzt „{{ nameOf(current) }}“ · Ziehen verschiebt · Rechtsklick oder lange drücken entfernt
        </p>
      </div>
    </div>
    <div class="sticky top-12 z-20 flex h-6 bg-panel font-mono text-[10px] text-text-muted" aria-hidden="true">
      <span class="sticky left-0 z-10 w-20 shrink-0 border-r bg-panel" />
      <span v-for="bar in bars" :key="bar" class="shrink-0 border-l border-border pl-1 leading-6" :class="(bar - 1) % 4 === 0 && 'border-line text-text'" :style="{ width: `${BAR}px` }">{{ bar }}</span>
    </div>
    <div class="flex">
      <ol class="sticky left-0 z-20 w-20 shrink-0 border-r bg-panel" aria-hidden="true">
        <li v-for="lane in lanes" :key="lane" class="flex items-center border-b px-2 text-xs text-text-muted" :style="{ height: `${LANE}px` }">
          Reihe {{ lane }}
        </li>
      </ol>
      <!-- The grid is the canvas of the song: one line per bar (stronger every four) and per lane. -->
      <div
        class="relative shrink-0 cursor-copy bg-surface"
        :style="{
          width: `${bars * BAR}px`,
          height: `${lanes * LANE}px`,
          backgroundImage: `linear-gradient(to bottom, var(--border) 1px, transparent 1px), linear-gradient(to right, var(--line) 1px, transparent 1px), linear-gradient(to right, var(--border) 1px, transparent 1px)`,
          backgroundSize: `100% ${LANE}px, ${BAR * 4}px 100%, ${BAR}px 100%`,
        }"
        role="group"
        aria-label="Song"
        @click="onCanvas"
      >
        <button
          v-for="clip in clips"
          :key="clip.id"
          class="absolute flex touch-none rounded-sm text-left shadow-[0_2px_4px_rgb(0_0_0/0.4)]"
          :class="drag?.clip.id === clip.id && 'z-10 opacity-80'"
          :style="{ left: `${at(clip).bar * BAR + 1}px`, top: `${at(clip).lane * LANE + 2}px`, width: `${barsOf(clip.patternId) * BAR - 2}px`, height: `${LANE - 4}px` }"
          :title="nameOf(clip.patternId)"
          :aria-label="`${nameOf(clip.patternId)}, Reihe ${clip.lane + 1}, ab Takt ${clip.bar + 1}. Pfeiltasten verschieben, Entf entfernt, Enter öffnet das Pattern`"
          @pointerdown="onDown($event, clip)"
          @pointermove="onMove"
          @pointerup="onUp"
          @pointercancel="drag = null"
          @contextmenu.prevent="remove(clip.id)"
          @keydown="onKey($event, clip)"
        >
          <PlaylistClip :pattern-id="clip.patternId" :name="nameOf(clip.patternId)" :color="colorOf(clip.userId)" />
        </button>
        <div data-song-playhead hidden class="pointer-events-none absolute inset-y-0 w-0.5 bg-led shadow-[0_0_8px_var(--led)]" :style="{ left: `calc(var(--bar, 0) * ${BAR}px)` }" />
      </div>
    </div>
  </div>
</template>
