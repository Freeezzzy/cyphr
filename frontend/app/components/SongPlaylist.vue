<script setup lang="ts">
import { MessageSquare as CommentIcon, PanelLeft as PickerIcon } from '@lucide/vue'

// The song, as the playlist of FL Studio: the pattern picker on the left (PlaylistPicker), then
// the lanes from top to bottom (PlaylistLanes) and the bars from left to right.
// The mouse and keys are in usePlaylistEditor and usePlaylistKeys; Ctrl + wheel zooms the bars,
// Alt + wheel the lanes (useZoom). A click on the bar numbers sets where the song starts when I play it.
// Each clip has the color of whoever placed it. The playlist grows with the song; the bar numbers
// and the lane names stay in view while it scrolls.
const { clips, lanes, bars, songBars, barsOf, songStart, place } = usePlaylist()
const { patterns, current } = usePatterns()
const { room } = useRoom()
const zoom = useZoom('song', { min: 12, max: 160, start: 48 }, { min: 28, max: 160, start: 44 }, () => grid.value)
const { pickerOpen, coarse, compact } = useWindows()
const grid = ref<HTMLElement>()
const BAR = zoom.width
const LANE = zoom.height
const editor = usePlaylistEditor(() => BAR.value, () => LANE.value)
const { drag, selected, shown, ghosts, area } = editor
useWindowKeys('song', usePlaylistKeys(selected))
usePlaylistTouch(() => grid.value, editor, zoom)
const selection = usePlaylistSelection(selected)
const { chosen, allMuted } = selection
const { openPlace } = useChatPanel()
const comment = () => chosen.value[0] && openPlace({ kind: 'clip', id: chosen.value[0].id })
const tool = usePlaylistTool()
const scroller = ref<HTMLElement>()
const CURSORS = { draw: 'cursor-copy', paint: 'cursor-copy', delete: 'cursor-not-allowed', mute: 'cursor-pointer', select: 'cursor-crosshair', zoom: 'cursor-zoom-in' }

// The zoom tool zooms where it is clicked (left in, right out); every other tool edits.
function onDown(event: PointerEvent) {
  if (tool.value !== 'zoom') return editor.down(event)
  if (!byFinger(event) && (event.button === 0 || event.button === 2)) zoom.zoomAt(event, event.button === 2 ? 1 / 1.5 : 1.5, grid.value!)
}

const nameOf = (patternId: string) => patterns.value.find(p => p.id === patternId)?.name ?? ''
const colorOf = (userId?: string) => personColor(room.value?.members.find(member => member.id === userId)?.colorIndex ?? -1)
const box = (at: { lane: number; bar: number; length: number }) => ({
  left: `${at.bar * BAR.value + 1}px`, top: `${at.lane * LANE.value + 2}px`, width: `${at.length * BAR.value - 2}px`, height: `${LANE.value - 4}px`,
})

// A pattern dragged in from the pattern list lands where it is let go.
function onDragOver(event: DragEvent) {
  if (event.dataTransfer?.types.includes(PATTERN_DRAG)) event.preventDefault()
}

function onDrop(event: DragEvent) {
  const id = event.dataTransfer?.getData(PATTERN_DRAG)
  if (!id) return
  const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
  place(id, Math.floor((event.clientY - box.top) / LANE.value), Math.floor((event.clientX - box.left) / BAR.value))
}

function onRuler(event: MouseEvent) {
  const left = (event.currentTarget as HTMLElement).getBoundingClientRect().left
  songStart.value = Math.max(0, Math.floor((event.clientX - left) / BAR.value))
}
</script>

<template>
  <div class="flex h-full">
    <PlaylistPicker v-if="pickerOpen" />
    <!-- The arrangement scrolls by itself; the picker beside it stays. -->
    <div ref="scroller" class="@container min-w-0 flex-1 overflow-auto">
      <div class="w-max min-w-full" @wheel="zoom.onWheel">
        <!-- Toolbar and bar numbers stay on top together, however high the toolbar wraps. -->
        <div class="sticky top-0 z-30">
          <div :class="!compact && 'border-b bg-panel'">
            <!-- On a phone the tools sit in the title bar of the window. -->
            <Teleport defer to="#tools-song" :disabled="!compact">
            <div class="flex items-center text-sm" :class="compact ? 'gap-x-1' : 'sticky left-0 h-12 w-[100cqw] gap-x-3 px-3'">
              <button
              class="flex size-9 shrink-0 items-center justify-center rounded-sm hover:bg-raised aria-pressed:bg-raised pointer-coarse:size-11"
              :aria-pressed="pickerOpen"
              aria-label="Pattern-Liste"
              title="Pattern-Liste ein/aus"
              @click="pickerOpen = !pickerOpen"
            >
              <PickerIcon class="size-4" aria-hidden="true" />
            </button>
            <button class="h-9 shrink-0 rounded-sm border border-line px-3 hover:bg-raised pointer-coarse:h-11" @click="place(current, 0, songBars)">
                {{ compact ? 'Ans Ende' : `„${nameOf(current)}“ ans Songende setzen` }}
              </button>
              <EditTools v-if="!coarse || !chosen.length" v-model="tool" :tools="PLAYLIST_TOOLS" />
              <SelectionBar
                v-else
                :class="compact && 'absolute inset-0 z-10 overflow-x-auto bg-titlebar px-2'"
                :count="chosen.length"
                :muted="allMuted"
                :can-open="chosen.length === 1"
                @remove="selection.remove"
                @duplicate="selection.duplicate"
                @mute="selection.toggleMute"
                @open="selection.openPattern"
                @comment="comment"
                @clear="selection.clear"
              />
              <button v-if="!coarse" class="flex h-9 shrink-0 items-center gap-1.5 rounded-sm px-2.5 hover:bg-raised disabled:opacity-40" :disabled="chosen.length !== 1" aria-label="Kommentieren" :title="chosen.length === 1 ? 'Ausgewählten Clip kommentieren' : 'Wähle zuerst einen Clip aus (Werkzeug Auswahl, E)'" @click="comment">
                <CommentIcon class="size-4" aria-hidden="true" /><span class="hidden @4xl:inline">Kommentieren</span>
              </button>
            </div>
            </Teleport>
          </div>
          <div v-if="!compact" class="sticky left-0 flex w-[100cqw] border-b bg-panel">
          <span class="w-28 shrink-0 border-r px-2 text-[10px] leading-4 text-text-muted">Übersicht</span>
          <PlaylistOverview v-model:bar="BAR" class="min-w-0 flex-1" :scroller="scroller" :bars="bars" :lanes="lanes" />
        </div>
        <div class="flex h-6 bg-panel font-mono text-[10px] text-text-muted">
            <span class="sticky left-0 z-10 w-28 shrink-0 border-r bg-panel" aria-hidden="true" />
            <div class="relative flex cursor-pointer" title="Klick setzt den Start des Songs" @click="onRuler">
              <span v-for="bar in bars" :key="bar" class="shrink-0 overflow-hidden border-l border-border pl-1 leading-6" :class="(bar - 1) % 4 === 0 && 'border-line text-text'" :style="{ width: `${BAR}px` }" aria-hidden="true">
                {{ BAR >= 24 || (bar - 1) % 4 === 0 ? bar : '' }}
              </span>
              <span class="pointer-events-none absolute bottom-0 size-0 -translate-x-1/2 border-x-[5px] border-t-[6px] border-x-transparent border-t-led" :style="{ left: `${songStart * BAR}px` }" aria-hidden="true" />
              <span class="sr-only" role="status">Song startet bei Takt {{ songStart + 1 }}</span>
            </div>
          </div>
        </div>
        <div class="flex">
          <PlaylistLanes v-model:height="LANE" :lanes="lanes" />
          <!-- The grid is the canvas of the song: one line per bar (stronger every four) and per lane; zoomed in, faint lines per beat. -->
          <div
            ref="grid"
            :class="CURSORS[tool]"
            class="relative shrink-0 touch-pan-x touch-pan-y select-none bg-surface outline-none [-webkit-touch-callout:none]"
            tabindex="-1"
            :style="{
              width: `${bars * BAR}px`,
              height: `${lanes * LANE}px`,
              backgroundImage: `linear-gradient(to bottom, var(--border) 1px, transparent 1px), linear-gradient(to right, var(--line) 1px, transparent 1px), linear-gradient(to right, var(--border) 1px, transparent 1px)${BAR >= 32 ? ', linear-gradient(to right, rgb(255 255 255 / 0.03) 1px, transparent 1px)' : ''}`,
              backgroundSize: `100% ${LANE}px, ${BAR * 4}px 100%, ${BAR}px 100%${BAR >= 32 ? `, ${BAR / 4}px 100%` : ''}`,
            }"
            role="group"
            aria-label="Song"
            data-zoom-origin
            @pointerdown="onDown"
            @pointermove="byFinger($event) || editor.over($event)"
            @pointerup="byFinger($event) || editor.up()"
            @pointercancel="byFinger($event) || (drag = null)"
            @contextmenu.prevent
            @dragover="onDragOver"
            @drop="onDrop"
          >
            <button
              v-for="clip in clips"
              :key="clip.id"
              :data-clip="clip.id"
              :data-place="`clip:${clip.id}`"
              class="absolute flex cursor-grab rounded-sm text-left shadow-[0_2px_4px_rgb(0_0_0/0.4)]"
              :class="[drag?.kind === 'move' && !drag.copy && drag.ids.includes(clip.id) && 'z-10 opacity-80', selected.includes(clip.id) && 'z-10 ring-2 ring-text ring-offset-1 ring-offset-surface']"
              :style="box(shown(clip))"
              :title="nameOf(clip.patternId)"
              :aria-label="`${nameOf(clip.patternId)}, Reihe ${clip.lane + 1}, ab Takt ${clip.bar + 1}, ${shown(clip).length} ${shown(clip).length === 1 ? 'Takt' : 'Takte'}${clip.muted ? ', stumm' : ''}${selected.includes(clip.id) ? ', ausgewählt' : ''}. Pfeiltasten verschieben, Entf entfernt, Enter öffnet das Pattern`"
            >
              <PlaylistClip :pattern-id="clip.patternId" :name="nameOf(clip.patternId)" :color="colorOf(clip.userId)" :repeats="shown(clip).length / barsOf(clip.patternId)" :muted="clip.muted" :narrow="shown(clip).length * BAR < 64" />
              <span data-edge class="absolute inset-y-0 right-0 w-2 cursor-ew-resize rounded-r-sm hover:bg-text/30" title="Ziehen ändert die Länge" aria-hidden="true" />
              <!-- For fingers: a grip behind the end of a selected clip. -->
              <span v-if="coarse && selected.includes(clip.id)" data-edge data-grip class="absolute inset-y-0 -right-7 flex w-9 items-center justify-end pr-2" aria-hidden="true">
                <span class="h-2/3 w-2 rounded-full bg-text" />
              </span>
            </button>
            <CommentMark v-for="clip in clips" :key="`comments-${clip.id}`" kind="clip" :target-id="clip.id" :name="nameOf(clip.patternId)" class="absolute z-10 -translate-x-full -translate-y-full" :style="{ left: `${(shown(clip).bar + shown(clip).length) * BAR - 8}px`, top: `${(shown(clip).lane + 1) * LANE - 3}px` }" />
            <div v-for="ghost in ghosts" :key="`ghost-${ghost.id}`" class="pointer-events-none absolute z-10 rounded-sm border-2 border-dashed border-text" :style="box(ghost)" aria-hidden="true" />
            <div v-if="area" class="pointer-events-none absolute z-20 border border-text bg-text/10" :style="{ left: `${area.bar * BAR}px`, top: `${area.lane * LANE}px`, width: `${area.bars * BAR}px`, height: `${area.lanes * LANE}px` }" aria-hidden="true" />
            <div data-song-playhead hidden class="pointer-events-none absolute inset-y-0 w-0.5 bg-led shadow-[0_0_8px_var(--led)]" :style="{ left: `calc(var(--bar, 0) * ${BAR}px)` }" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
