<script setup lang="ts">
import { useLocalStorage } from '@vueuse/core'
import type { Track } from '~/types/room'

// The piano roll window, as in FL Studio: one melodic track of the pattern I work on, pitches from
// C7 down to C2 next to a drawn keyboard, time in steps from left to right. Notes are bars with a
// length; the velocity lane sits underneath. The mouse is read over the whole grid and turned into
// a step and a pitch (see useRollEditor); the keyboard works through useRollKeys while the roll is the
// active window, fingers through useRollTouch. The cursor keys (arrows without a selection, Enter) only with the grid in focus, where
// the cursor can be seen.
const { room, tracks, suggestions } = useRoom()
const { trackId } = useRoll()
const { ownerOf, suggests } = useOwnership()
const melodic = computed(() => tracks.value.filter(t => isMelodic(t.sound)))
const track = computed<Track | undefined>(() => melodic.value.find(t => t.id === trackId.value) ?? melodic.value[0])
const editor = useRollEditor(track)
const { shown, selected, drag, replace } = editor
const { cursor, onKeydown } = useRollKeys(track, editor)
const tool = useRollTool()
const TOOL_CURSORS = { draw: '', paint: 'copy', delete: 'not-allowed', mute: 'pointer', select: 'crosshair', zoom: 'zoom-in' }

// Ctrl + wheel makes the steps wider, Alt + wheel the rows taller (useZoom); bigger at first for fingers.
const { coarse, compact } = useWindows()
const zoom = useZoom('roll', { min: 10, max: 96, start: coarse.value ? 40 : 28 }, { min: 12, max: 40, start: coarse.value ? 28 : 20 }, () => canvas.value)
// On a touch screen the velocity lane is folded away at first, to leave its height to the notes.
const velocityOpen = useLocalStorage('cyphr-velocity', false)
const CELL = zoom.width
const ROW = zoom.height
const PITCHES = Array.from({ length: HIGHEST_PITCH - LOWEST_PITCH + 1 }, (_, i) => HIGHEST_PITCH - i)
const color = computed(() => (track.value && ownerOf(track.value) ? personColor(ownerOf(track.value)!.colorIndex) : 'var(--free-note)'))
const locked = computed(() => !!track.value && suggests(track.value))
const open = computed(() => Object.entries(suggestions.value).filter(([key]) => key.startsWith(`${track.value?.id}:`)).map(([, s]) => s))

const suggester = (userId: string) => personColor(room.value?.members.find(m => m.id === userId)?.colorIndex ?? -1)

const canvas = ref<HTMLElement>()
const pointer = ref('default')
const focused = ref(false)

// Where the pointer is: the step and pitch under it, and whether it is on the right end of a note.
function cellAt(event: Point) {
  const rect = canvas.value!.getBoundingClientRect()
  const x = event.clientX - rect.left
  const step = Math.min(Math.max(1, editor.limit()) - 1, Math.max(0, Math.floor(x / CELL.value)))
  const pitch = Math.min(HIGHEST_PITCH, Math.max(LOWEST_PITCH, HIGHEST_PITCH - Math.floor((event.clientY - rect.top) / ROW.value)))
  const note = editor.noteAt({ step, pitch })
  const nearEnd = !!note && x > (note.start + note.length) * CELL.value - Math.min(8, (note.length * CELL.value) / 3)
  return { cell: { step, pitch }, note, nearEnd }
}

useRollTouch(() => canvas.value, editor, cellAt, zoom, () => locked.value)

function onDown(event: PointerEvent) {
  if (byFinger(event)) return
  canvas.value!.focus({ preventScroll: true })
  // The zoom tool zooms where it is clicked (left in, right out); every other tool edits.
  if (tool.value === 'zoom') return (event.button === 0 || event.button === 2) && zoom.zoomAt(event, event.button === 2 ? 1 / 1.5 : 1.5, canvas.value!)
  canvas.value!.setPointerCapture(event.pointerId)
  const { cell, nearEnd } = cellAt(event)
  cursor.value = cell
  editor.down(event, cell, nearEnd)
}

function onMove(event: PointerEvent) {
  if (byFinger(event)) return
  const { cell, note, nearEnd } = cellAt(event)
  if (drag.value) editor.over(cell)
  else pointer.value = locked.value ? 'pointer' : TOOL_CURSORS[tool.value] || (nearEnd ? 'ew-resize' : note ? 'grab' : 'default')
}

const area = computed(() => {
  const d = drag.value
  if (d?.mode !== 'select') return null
  const [s0, s1] = [Math.min(d.from.step, d.to.step), Math.max(d.from.step, d.to.step)]
  return { left: s0 * CELL.value, top: (HIGHEST_PITCH - Math.max(d.from.pitch, d.to.pitch)) * ROW.value, width: (s1 - s0 + 1) * CELL.value, height: (Math.abs(d.from.pitch - d.to.pitch) + 1) * ROW.value }
})
const status = computed(() => {
  const note = editor.noteAt(cursor.value)
  return `${noteName(cursor.value.pitch)}, Schritt ${cursor.value.step + 1}${note ? `, Note über ${note.length} ${note.length === 1 ? 'Step' : 'Steps'}` : ''}${selected.value.size ? `, ${selected.value.size} ausgewählt` : ''}`
})

// Open with the octave above C4 at the top, so C4 and the notes around it are in view.
watch(() => track.value?.id, async () => {
  await nextTick()
  document.querySelector(`[data-pitch="${DEFAULT_PITCH + 12}"]`)?.scrollIntoView({ block: 'start', inline: 'nearest' })
}, { immediate: true })
watch(() => track.value?.id, () => (selected.value = new Set()))

useWindowKeys('roll', (event) => {
  const cursorKey = event.key === 'Enter' || (event.key.startsWith('Arrow') && !selected.value.size)
  if (!cursorKey || event.target === canvas.value) onKeydown(event)
})
</script>

<template>
  <div class="flex min-h-full w-max min-w-full flex-col">
    <p v-if="!track" class="max-w-[60ch] p-4 text-sm text-text-muted">
      In diesem Pattern gibt es noch keine Spur mit Tönen. Leg im Browser links Synth-Bass, Piano, Synth Lead oder Synth Pad als Spur an, dann spielst du hier Melodien und Akkorde.
    </p>
    <template v-else>
      <div class="sticky top-0 z-30 bg-panel" :class="(!compact || open.length > 0) && 'border-b'">
        <!-- On a phone the tools sit in the title bar of the window. -->
        <Teleport defer to="#tools-roll" :disabled="!compact">
          <RollToolbar v-model:velocity="velocityOpen" :track="track" :melodic="melodic" :editor="editor" :locked-by="locked ? ownerOf(track)?.name ?? '' : undefined" />
        </Teleport>
        <div v-if="open.length" class="sticky left-0 w-max px-3 pb-2">
          <SuggestionBar :track="track" />
        </div>
      </div>
      <div class="flex flex-1" @wheel="zoom.onWheel">
        <RollKeyboard :pitches="PITCHES" :row="ROW" :sound="track.sound" />
        <div
          ref="canvas"
          tabindex="0"
          role="application"
          data-zoom-origin
          :aria-label="`Piano Roll ${track.name}. Pfeiltasten bewegen den Cursor, Enter setzt oder löscht eine Note, Strg+A wählt alles aus.`"
          class="relative shrink-0 touch-pan-x touch-pan-y select-none [-webkit-touch-callout:none] focus-visible:outline-offset-[-2px]"
          :style="{ width: `${editor.limit() * CELL}px`, height: `${PITCHES.length * ROW}px`, cursor: pointer }"
          @pointerdown="onDown"
          @pointermove="onMove"
          @pointerup="byFinger($event) || editor.up()"
          @pointercancel="byFinger($event) || editor.up()"
          @contextmenu.prevent
          @focus="focused = true"
          @blur="focused = false"
        >
          <div v-for="pitch in PITCHES" :key="pitch" class="border-b border-border" :class="isBlackKey(pitch) ? 'bg-surface' : 'bg-pad/60'" :style="{ height: `${ROW}px` }" />
          <!-- Lines per step, stronger every beat, strongest every bar. -->
          <div
            class="pointer-events-none absolute inset-0"
            :style="{
              backgroundImage: 'linear-gradient(to right, var(--line) 1px, transparent 1px), linear-gradient(to right, var(--pad-edge) 1px, transparent 1px), linear-gradient(to right, var(--border) 1px, transparent 1px)',
              backgroundSize: `${CELL * 16}px 100%, ${CELL * 4}px 100%, ${CELL}px 100%`,
            }"
          />
          <div
            v-for="note in shown"
            :key="rollId(note)"
            class="pointer-events-none absolute flex items-center overflow-hidden rounded-[2px] border px-1 font-mono text-[10px] text-surface"
            :class="[selected.has(rollId(note)) ? 'border-text ring-1 ring-text' : 'border-black/30', note.muted && 'grayscale line-through']"
            :style="{ left: `${note.start * CELL}px`, top: `${(HIGHEST_PITCH - note.pitch) * ROW}px`, width: `${note.length * CELL - 1}px`, height: `${ROW - 1}px`, backgroundColor: color, opacity: note.muted ? 0.3 : 0.55 + 0.45 * (note.velocity / 127) }"
          >
            <span v-if="note.length * CELL > 34">{{ noteName(note.pitch) }}</span>
          </div>
          <!-- For fingers: a grip behind the end of each selected note changes its length. -->
          <template v-if="coarse && !locked">
            <span v-for="note in shown.filter(n => selected.has(rollId(n)))" :key="`grip-${rollId(note)}`" class="pointer-events-none absolute w-2 rounded-full bg-text" :style="{ left: `${(note.start + note.length) * CELL + 6}px`, top: `${(HIGHEST_PITCH - note.pitch) * ROW + 3}px`, height: `${ROW - 7}px` }" />
          </template>
          <div
            v-for="s in open"
            :key="`s${s.start}:${s.pitch}`"
            class="pointer-events-none absolute rounded-[2px] border-2 border-dashed"
            :style="{ left: `${s.start * CELL}px`, top: `${(HIGHEST_PITCH - s.pitch) * ROW}px`, width: `${CELL}px`, height: `${ROW}px`, borderColor: suggester(s.userId) }"
          />
          <!-- The bar behind the end of the track: a note there makes the track longer (useRollSpace). -->
          <div v-if="editor.limit() > track.steps" class="pointer-events-none absolute inset-y-0 right-0 border-l-2 border-line bg-black/30" :style="{ left: `${track.steps * CELL}px` }" />
          <div v-if="area" class="pointer-events-none absolute border border-text bg-text/10" :style="{ left: `${area.left}px`, top: `${area.top}px`, width: `${area.width}px`, height: `${area.height}px` }" />
          <div v-if="focused" class="pointer-events-none absolute rounded-[2px] outline-2 outline-text" :style="{ left: `${cursor.step * CELL}px`, top: `${(HIGHEST_PITCH - cursor.pitch) * ROW}px`, width: `${CELL}px`, height: `${ROW}px` }" />
          <div :data-roll-playhead="track.id" hidden class="pointer-events-none absolute inset-y-0 w-0.5 bg-led shadow-[0_0_8px_var(--led)]" :style="{ left: `calc(var(--step, 0) * ${CELL}px)` }" />
        </div>
        <!-- Behind the end of the track, as in FL: darker, nothing to place there. -->
        <div class="min-w-8 flex-1 border-l-2 border-line bg-surface" aria-hidden="true" />
      </div>
      <div v-if="!coarse || velocityOpen" class="sticky bottom-0 z-20 flex">
        <div class="sticky left-0 z-10 w-16 shrink-0 border-t bg-panel px-1 pt-1 text-[10px] text-text-muted">Velocity</div>
        <VelocityLane :notes="shown" :selected="selected" :cell="CELL" :color="color" :editable="!locked" :style="{ width: `${editor.limit() * CELL}px` }" @change="replace" />
        <div class="min-w-8 flex-1 border-t bg-surface" aria-hidden="true" />
      </div>
      <p class="sr-only" aria-live="polite">{{ status }}</p>
    </template>
  </div>
</template>
