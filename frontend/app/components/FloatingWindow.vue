<script setup lang="ts">
import { Maximize2 as MaxIcon, Minimize2 as RestoreIcon, X as CloseIcon } from '@lucide/vue'
import type { WindowId } from '~/composables/useWindows'

// One window on the workspace, as in FL Studio. Drag the title bar to move it, an edge or corner to
// resize it; a double click on the title bar maximises it or brings it back. Any click brings it to
// the front, and so does moving into it with Tab: the window in front is the active one, whose keys work
// (useWindowKeys). Below 1024 px it fills the workspace and its title bar switches between the windows;
// on a phone the window's own tools sit there too (teleported to #tools-…).
const props = defineProps<{ id: WindowId; title: string }>()
const { frames, order, floating, area, set, front, close } = useWindows()

const frame = computed(() => frames.value![props.id])
const filled = computed(() => !floating.value || frame.value.max)
// A window may hang out of the workspace, but never so far that its title bar can't be reached.
const style = computed(() => filled.value
  ? { inset: '0', zIndex: order.value.indexOf(props.id) + 1 }
  : {
      left: `${Math.min(Math.max(frame.value.x, 80 - frame.value.w), area.value.width - 80)}px`,
      top: `${Math.min(Math.max(frame.value.y, 0), area.value.height - 32)}px`,
      width: `${frame.value.w}px`,
      height: `${frame.value.h}px`,
      zIndex: order.value.indexOf(props.id) + 1,
    })

const EDGES = [
  ['n', 'inset-x-3 top-0 h-1.5 cursor-ns-resize'], ['s', 'inset-x-3 bottom-0 h-1.5 cursor-ns-resize'],
  ['w', 'inset-y-3 left-0 w-1.5 cursor-ew-resize'], ['e', 'inset-y-3 right-0 w-1.5 cursor-ew-resize'],
  ['nw', 'left-0 top-0 size-3 cursor-nwse-resize'], ['se', 'bottom-0 right-0 size-3 cursor-nwse-resize'],
  ['ne', 'right-0 top-0 size-3 cursor-nesw-resize'], ['sw', 'bottom-0 left-0 size-3 cursor-nesw-resize'],
] as const

// Moving ('') or resizing: every pointer move sets the frame anew from where the drag began.
function drag(event: PointerEvent, edges: string) {
  if (event.button !== 0 || filled.value || (event.target as HTMLElement).closest('button')) return
  const start = { ...frame.value }
  const handle = event.currentTarget as HTMLElement
  handle.setPointerCapture(event.pointerId)
  const move = (e: PointerEvent) => set(props.id, reframe(start, e.clientX - event.clientX, e.clientY - event.clientY, edges))
  handle.addEventListener('pointermove', move)
  handle.addEventListener('pointerup', () => handle.removeEventListener('pointermove', move), { once: true })
}
</script>

<template>
  <section
    :aria-label="title"
    class="absolute flex flex-col overflow-hidden bg-panel"
    :class="filled ? '' : 'rounded-sm border border-line shadow-edge'"
    :style="style"
    @pointerdown.capture="front(id)"
    @focusin="front(id)"
  >
    <header
      class="relative flex h-8 shrink-0 select-none items-center gap-1 border-b bg-titlebar pl-2 pr-1 max-lg:pointer-coarse:h-11"
      :class="!filled && 'cursor-grab active:cursor-grabbing'"
      @pointerdown="drag($event, '')"
      @dblclick="floating && !($event.target as HTMLElement).closest('button') && set(id, { max: !frame.max })"
    >
      <WindowTabs v-if="!floating" :current="id" />
      <h2 v-else class="silk min-w-0 flex-1 truncate" :class="order.at(-1) === id ? 'text-text' : 'text-text-muted'">
        {{ title }}
      </h2>
      <slot name="tools" />
      <div v-show="!floating" :id="`tools-${id}`" class="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto" />
      <template v-if="floating">
        <button class="flex size-6 items-center justify-center rounded-sm text-text-muted hover:bg-raised hover:text-text" :aria-label="frame.max ? `${title} wiederherstellen` : `${title} maximieren`" :title="frame.max ? 'Wiederherstellen' : 'Maximieren'" @click="set(id, { max: !frame.max })">
          <RestoreIcon v-if="frame.max" class="size-3.5" aria-hidden="true" />
          <MaxIcon v-else class="size-3.5" aria-hidden="true" />
        </button>
        <button class="flex size-6 items-center justify-center rounded-sm text-text-muted hover:bg-raised hover:text-text" :aria-label="`${title} schließen`" :title="`Schließen (${WINDOWS.find(w => w.id === id)?.key})`" @click="close(id)">
          <CloseIcon class="size-3.5" aria-hidden="true" />
        </button>
      </template>
    </header>
    <!-- A container, so a toolbar inside can be as wide as the window (100cqw) and wrap, not overflow. -->
    <div class="@container min-h-0 flex-1 overflow-auto">
      <slot />
    </div>
    <template v-if="!filled">
      <div v-for="[edges, where] in EDGES" :key="edges" class="absolute z-10 touch-none" :class="where" aria-hidden="true" @pointerdown="drag($event, edges)" />
    </template>
  </section>
</template>
