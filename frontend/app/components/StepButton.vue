<script setup lang="ts">
import { Minus as MinusIcon, Plus as PlusIcon } from '@lucide/vue'
import type { Peer } from '~/types/live'
import type { Track } from '~/types/room'

// One step of a track, drawn as a pad. Set = lit in the owner's color (light grey on a free track).
// A suggestion is dashed in the color of whoever made it, with + (set it) or − (clear it),
// so it reads without color as well. The playhead is set from outside as data-now (see useTransport).
// Every other beat is tinted, so the groups of four read at a glance. In the piano roll a pad is one pitch (compact). summary: the folded row of a melodic track,
// lit when the step holds any note; a click opens the piano roll instead of setting a note.
const props = withDefaults(defineProps<{ track: Track; start: number; focused: boolean; hover?: Peer; pitch?: number; compact?: boolean; summary?: boolean }>(), { pitch: DEFAULT_PITCH })
const emit = defineEmits<{ focus: []; expand: [] }>()

const { room, notes, suggestions } = useRoom()
const { ownerOf, suggests, pressStep } = useOwnership()

const prefix = computed(() => `${props.track.id}:${props.start}:`)
const chord = computed(() => (props.summary ? Object.keys(notes.value).filter(key => key.startsWith(prefix.value)).length : 0))
const on = computed(() => (props.summary ? chord.value > 0 : notes.value[stepKey(props.track.id, props.start, props.pitch)] !== undefined))
const suggestion = computed(() => (props.summary
  ? Object.entries(suggestions.value).find(([key]) => key.startsWith(prefix.value))?.[1]
  : suggestions.value[stepKey(props.track.id, props.start, props.pitch)]))
const owner = computed(() => ownerOf(props.track))
const noteColor = computed(() => (owner.value ? personColor(owner.value.colorIndex) : 'var(--free-note)'))
const suggester = computed(() => room.value?.members.find(member => member.id === suggestion.value?.userId))
const suggestColor = computed(() => personColor(suggester.value?.colorIndex ?? -1))

// A lit pad glows a little in its own color, like an LED under a rubber pad.
const glow = computed(() => (on.value && !suggestion.value ? `0 0 14px -4px ${noteColor.value}, inset 0 1px 0 rgb(255 255 255 / 0.3)` : ''))
const ring = computed(() => (props.hover ? `0 0 0 2px var(--panel), 0 0 0 4px ${personColor(props.hover.colorIndex)}` : ''))

const style = computed(() => ({
  ...(on.value && { backgroundColor: suggestion.value ? `color-mix(in srgb, ${noteColor.value} 35%, var(--pad))` : noteColor.value, borderColor: noteColor.value }),
  ...(suggestion.value && { borderColor: suggestColor.value, borderStyle: 'dashed', borderWidth: '2px', color: suggestColor.value }),
  ...((glow.value || ring.value) && { boxShadow: [ring.value, glow.value].filter(Boolean).join(', ') }),
}))

const label = computed(() => {
  if (props.summary) return `${props.track.name}, Schritt ${props.start + 1}, ${chord.value === 1 ? '1 Ton' : `${chord.value} Töne`} – Pianoroll öffnen`
  let text = `${props.track.name}, Schritt ${props.start + 1}`
  if (props.compact) text += `, ${noteName(props.pitch)}`
  if (suggestion.value) text += `, Vorschlag von ${suggester.value?.name ?? 'jemandem'}: ${suggestion.value.wanted ? 'setzen' : 'entfernen'}`
  if (suggests(props.track)) text += ', gesperrt – dein Klick wird ein Vorschlag'
  return text
})
</script>

<template>
  <button
    :data-track="track.id"
    :data-step="start"
    :data-lane="compact ? `${track.id}:${pitch}` : track.id"
    :tabindex="focused ? 0 : -1"
    :aria-pressed="summary ? undefined : on"
    :aria-haspopup="summary ? 'true' : undefined"
    :aria-label="label"
    :style="style"
    class="flex w-(--pad) items-center justify-center rounded-[3px] border transition-transform duration-100 ease-out active:scale-90"
    :class="[compact ? 'h-6 pointer-coarse:h-8' : 'h-(--pad)', on
      ? 'data-now:scale-90 data-now:brightness-125'
      : [compact && isBlackKey(pitch) ? 'bg-surface' : Math.floor(start / 4) % 2 ? 'bg-downbeat' : 'bg-pad', 'border-pad-edge shadow-pad hover:border-pad-hi data-now:border-pad-hi data-now:bg-playhead']]"
    @click="summary ? emit('expand') : pressStep(track, start, pitch)"
    @focus="emit('focus')"
  >
    <PlusIcon v-if="suggestion?.wanted" :class="compact ? 'size-3' : 'size-4'" stroke-width="3" aria-hidden="true" />
    <MinusIcon v-else-if="suggestion" :class="compact ? 'size-3' : 'size-4'" stroke-width="3" aria-hidden="true" />
    <span v-else-if="summary && chord > 1" class="font-mono text-xs font-medium text-surface" aria-hidden="true">{{ chord }}</span>
  </button>
</template>
