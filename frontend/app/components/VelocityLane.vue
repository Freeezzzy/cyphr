<script setup lang="ts">
import type { RollNote } from '~/composables/useRollEditor'

// The velocity lane under the piano roll, as in FL Studio: one stem per note at its start,
// as high as the note is loud. Pressing and dragging sets the stems under the pointer to its height;
// with a selection only the selected notes change. Sent once, on letting go.
const props = defineProps<{ notes: RollNote[]; selected: Set<string>; cell: number; color: string; editable: boolean }>()
const emit = defineEmits<{ change: [before: RollNote[], after: RollNote[]] }>()
const HEIGHT = 64

// While dragging: the new velocity per note, only on my screen.
const changed = ref(new Map<string, number>())
const dragging = ref(false)
const velocityOf = (note: RollNote) => changed.value.get(rollId(note)) ?? note.velocity

function at(event: PointerEvent) {
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const step = Math.floor((event.clientX - rect.left) / props.cell)
  const velocity = Math.round(Math.min(127, Math.max(1, (1 - (event.clientY - rect.top) / HEIGHT) * 127)))
  const under = props.notes.filter(n => n.start === step && (!props.selected.size || props.selected.has(rollId(n))))
  const next = new Map(changed.value)
  for (const note of under) next.set(rollId(note), velocity)
  changed.value = next
}

function down(event: PointerEvent) {
  if (!props.editable || event.button !== 0) return
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  dragging.value = true
  at(event)
}

function up() {
  if (!dragging.value) return
  dragging.value = false
  const before = props.notes.filter(n => changed.value.has(rollId(n)) && changed.value.get(rollId(n)) !== n.velocity)
  emit('change', before, before.map(n => ({ ...n, velocity: changed.value.get(rollId(n))! })))
  changed.value = new Map()
}
</script>

<template>
  <div
    class="relative border-t bg-surface"
    :class="editable && 'cursor-ns-resize touch-none'"
    :style="{ height: `${HEIGHT}px` }"
    aria-hidden="true"
    @pointerdown="down"
    @pointermove="dragging && at($event)"
    @pointerup="up"
    @pointercancel="up"
  >
    <span
      v-for="note in notes"
      :key="rollId(note)"
      class="absolute bottom-0 w-1 rounded-t-[1px]"
      :style="{ left: `${note.start * cell + 2}px`, height: `${(velocityOf(note) / 127) * (HEIGHT - 6)}px`, backgroundColor: color, opacity: selected.size && !selected.has(rollId(note)) ? 0.35 : 1 }"
    >
      <span class="absolute -top-1 left-1/2 size-2 -translate-x-1/2 rounded-full" :style="{ backgroundColor: color }" />
    </span>
  </div>
</template>
