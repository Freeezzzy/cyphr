<script setup lang="ts">
import { Minus as MinusIcon, Plus as PlusIcon } from '@lucide/vue'
import type { Peer } from '~/types/live'
import type { Track } from '~/types/room'

// One step of a track, drawn as a pad. Set = lit in the owner's color (light grey on a free track).
// A suggestion is dashed in the color of whoever made it, with + (set it) or − (clear it),
// so it reads without color as well. The playhead is set from outside as data-now (see useTransport).
const props = defineProps<{ track: Track; start: number; focused: boolean; hover?: Peer }>()
const emit = defineEmits<{ focus: [] }>()

const { room, notes, suggestions } = useRoom()
const { ownerOf, suggests, pressStep } = useOwnership()

const on = computed(() => notes.value[stepKey(props.track.id, props.start)] !== undefined)
const suggestion = computed(() => suggestions.value[stepKey(props.track.id, props.start)])
const owner = computed(() => ownerOf(props.track))
const noteColor = computed(() => (owner.value ? personColor(owner.value.colorIndex) : 'var(--free-note)'))
const suggester = computed(() => room.value?.members.find(member => member.id === suggestion.value?.userId))
const suggestColor = computed(() => personColor(suggester.value?.colorIndex ?? -1))

// A lit pad glows a little in its own color, like an LED under a rubber pad.
const glow = computed(() => (on.value && !suggestion.value ? `0 0 14px -4px ${noteColor.value}, inset 0 1px 0 rgb(255 255 255 / 0.3)` : ''))
const ring = computed(() => (props.hover ? `0 0 0 2px var(--device), 0 0 0 4px ${personColor(props.hover.colorIndex)}` : ''))

const style = computed(() => ({
  ...(on.value && { backgroundColor: suggestion.value ? `color-mix(in srgb, ${noteColor.value} 35%, var(--pad))` : noteColor.value, borderColor: noteColor.value }),
  ...(suggestion.value && { borderColor: suggestColor.value, borderStyle: 'dashed', borderWidth: '2px', color: suggestColor.value }),
  ...((glow.value || ring.value) && { boxShadow: [ring.value, glow.value].filter(Boolean).join(', ') }),
}))

const label = computed(() => {
  let text = `${props.track.name}, Schritt ${props.start + 1}`
  if (suggestion.value) text += `, Vorschlag von ${suggester.value?.name ?? 'jemandem'}: ${suggestion.value.wanted ? 'setzen' : 'entfernen'}`
  if (suggests(props.track)) text += ', gesperrt – dein Klick wird ein Vorschlag'
  return text
})
</script>

<template>
  <button
    :data-track="track.id"
    :data-step="start"
    :tabindex="focused ? 0 : -1"
    :aria-pressed="on"
    :aria-label="label"
    :style="style"
    class="flex size-11 items-center justify-center rounded-sm border transition-transform duration-100 ease-out active:scale-90"
    :class="on
      ? 'data-now:scale-90 data-now:brightness-125'
      : [start % 4 === 0 ? 'bg-downbeat' : 'bg-pad', 'border-pad-edge shadow-[inset_0_1px_0_rgb(255_255_255/0.05)] hover:border-text data-now:border-text data-now:bg-playhead']"
    @click="pressStep(track, start)"
    @focus="emit('focus')"
  >
    <PlusIcon v-if="suggestion?.wanted" class="size-4" stroke-width="3" aria-hidden="true" />
    <MinusIcon v-else-if="suggestion" class="size-4" stroke-width="3" aria-hidden="true" />
  </button>
</template>
