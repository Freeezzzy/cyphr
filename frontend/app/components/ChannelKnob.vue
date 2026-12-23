<script setup lang="ts">
// A knob of a channel, as in FL Studio: drag up or down, or turn the mouse wheel; double click resets it.
// With the keyboard it is a slider: arrows by 1, with Shift by 10, Home and End to the ends.
// While turning, only the knob moves; the value is sent once, on letting go (or after the wheel rests).
// bipolar: the ring grows from the middle (pan), not from the left end (volume).
const props = defineProps<{ value: number; min: number; max: number; reset: number; label: string; text: string; bipolar?: boolean; disabled?: boolean }>()
const emit = defineEmits<{ change: [value: number] }>()

const shown = ref<number | null>(null)
const now = computed(() => shown.value ?? props.value)
const clamp = (v: number) => Math.round(Math.min(props.max, Math.max(props.min, v)))
// The ring runs from -135° to 135°, as on a hardware knob.
const angle = (v: number) => -135 + ((v - props.min) / (props.max - props.min)) * 270
const point = (deg: number, r = 9) => `${12 + r * Math.sin((deg * Math.PI) / 180)} ${12 - r * Math.cos((deg * Math.PI) / 180)}`
const arc = computed(() => {
  const [a, b] = [props.bipolar ? 0 : -135, angle(now.value)].sort((x, y) => x - y)
  return `M ${point(a!)} A 9 9 0 ${b! - a! > 180 ? 1 : 0} 1 ${point(b!)}`
})

let start: { y: number; value: number } | null = null
let wheelTimer: ReturnType<typeof setTimeout> | undefined

function commit() {
  if (shown.value !== null && shown.value !== props.value) emit('change', shown.value)
  shown.value = null
}

function down(event: PointerEvent) {
  if (props.disabled || event.button !== 0) return
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  start = { y: event.clientY, value: props.value }
}

function move(event: PointerEvent) {
  // 100 px of travel cover the whole range.
  if (start) shown.value = clamp(start.value + ((start.y - event.clientY) / 100) * (props.max - props.min))
}

function up() {
  start = null
  commit()
}

function wheel(event: WheelEvent) {
  if (props.disabled) return
  shown.value = clamp(now.value + (event.deltaY < 0 ? 1 : -1) * (props.max - props.min) / 50)
  clearTimeout(wheelTimer)
  wheelTimer = setTimeout(commit, 300)
}

function key(event: KeyboardEvent) {
  const by = event.shiftKey ? 10 : 1
  const next = { ArrowUp: now.value + by, ArrowRight: now.value + by, ArrowDown: now.value - by, ArrowLeft: now.value - by, Home: props.min, End: props.max }[event.key]
  if (next === undefined || props.disabled) return
  event.preventDefault()
  shown.value = clamp(next)
  commit()
}
</script>

<template>
  <span
    role="slider"
    :tabindex="disabled ? -1 : 0"
    :aria-label="label"
    :aria-valuemin="min"
    :aria-valuemax="max"
    :aria-valuenow="now"
    :aria-valuetext="text"
    :aria-disabled="disabled || undefined"
    :title="`${label}: ${text}${disabled ? '' : ' · ziehen, Mausrad, Doppelklick setzt zurück'}`"
    class="flex size-7 shrink-0 touch-none items-center justify-center rounded-full"
    :class="disabled ? 'opacity-50' : 'cursor-ns-resize hover:bg-raised'"
    @pointerdown="down"
    @pointermove="move"
    @pointerup="up"
    @pointercancel="up"
    @wheel.prevent="wheel"
    @keydown="key"
    @dblclick="!disabled && emit('change', reset)"
  >
    <svg viewBox="0 0 24 24" class="size-6" aria-hidden="true">
      <path :d="`M ${point(-135)} A 9 9 0 1 1 ${point(135)}`" fill="none" stroke="var(--pad)" stroke-width="3" stroke-linecap="round" />
      <path v-if="now !== (bipolar ? 0 : min)" :d="arc" fill="none" stroke="var(--text)" stroke-width="3" stroke-linecap="round" />
      <line x1="12" y1="12" :x2="point(angle(now), 6).split(' ')[0]" :y2="point(angle(now), 6).split(' ')[1]" stroke="var(--text-muted)" stroke-width="2" stroke-linecap="round" />
    </svg>
  </span>
</template>
