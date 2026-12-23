<script setup lang="ts">
import { Minus as MinusIcon, Plus as PlusIcon } from '@lucide/vue'
import type { Peer } from '~/types/live'
import type { Track } from '~/types/room'

// One step of a track. Filled = a note, in the owner's color (white on a free track).
// A suggestion is dashed in the color of whoever made it, with + (set it) or − (clear it),
// so it reads without color as well. The playhead is set from outside as data-now (see useTransport).
const props = defineProps<{ track: Track; start: number; focused: boolean; hover?: Peer }>()
const emit = defineEmits<{ focus: [] }>()

const { room, notes, suggestions } = useRoom()
const { ownerOf, suggests, pressStep } = useOwnership()

const on = computed(() => notes.value[stepKey(props.track.id, props.start)] !== undefined)
const suggestion = computed(() => suggestions.value[stepKey(props.track.id, props.start)])
const owner = computed(() => ownerOf(props.track))
const noteColor = computed(() => (owner.value ? personColor(owner.value.colorIndex) : 'var(--text)'))
const suggester = computed(() => room.value?.members.find(member => member.id === suggestion.value?.userId))
const suggestColor = computed(() => personColor(suggester.value?.colorIndex ?? -1))

const style = computed(() => ({
  ...(on.value && { backgroundColor: suggestion.value ? `color-mix(in srgb, ${noteColor.value} 35%, var(--raised))` : noteColor.value, borderColor: noteColor.value }),
  ...(suggestion.value && { borderColor: suggestColor.value, borderStyle: 'dashed', borderWidth: '2px', color: suggestColor.value }),
  ...(props.hover && { boxShadow: `0 0 0 2px var(--surface), 0 0 0 4px ${personColor(props.hover.colorIndex)}` }),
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
    class="flex size-11 items-center justify-center rounded-sm border transition-transform duration-100 active:scale-90"
    :class="on
      ? 'data-now:scale-90 data-now:brightness-125'
      : [start === 0 ? 'bg-downbeat' : 'bg-raised', 'border-line data-now:bg-playhead data-now:border-text']"
    @click="pressStep(track, start)"
    @focus="emit('focus')"
  >
    <PlusIcon v-if="suggestion?.wanted" class="size-4" stroke-width="3" aria-hidden="true" />
    <MinusIcon v-else-if="suggestion" class="size-4" stroke-width="3" aria-hidden="true" />
  </button>
</template>
