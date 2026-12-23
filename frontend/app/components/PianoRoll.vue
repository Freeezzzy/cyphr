<script setup lang="ts">
import { ChevronDown as DownIcon, ChevronUp as UpIcon } from '@lucide/vue'
import type { Track } from '~/types/room'

// The opened melodic track: one row per pitch of an octave, highest on top. Several notes on one
// step make a chord. The arrows at the top and bottom row move the view an octave up or down.
const props = defineProps<{ track: Track; focus: { lane: string; step: number } }>()
const emit = defineEmits<{ focus: [lane: string, start: number] }>()
const { pitchesOf, octaveOf, shift } = useRoll()

const pitches = computed(() => pitchesOf(props.track.id))
const groups = computed(() => {
  const steps = [...Array(props.track.steps).keys()]
  return Array.from({ length: Math.ceil(steps.length / 4) }, (_, i) => steps.slice(i * 4, i * 4 + 4))
})
const lane = (pitch: number) => `${props.track.id}:${pitch}`
</script>

<template>
  <div role="rowgroup" class="flex flex-col gap-1" :aria-label="`Pianoroll ${track.name}, Oktave ${octaveOf(track.id)}`">
    <div v-for="(pitch, row) in pitches" :key="pitch" role="row" class="flex items-center gap-4">
      <div role="rowheader" class="sticky left-0 z-10 flex h-7 w-36 shrink-0 items-center justify-end gap-2 bg-device pr-2 sm:w-52">
        <button
          v-if="row === 0 || row === pitches.length - 1"
          class="flex size-7 items-center justify-center rounded-sm text-text-muted hover:bg-raised hover:text-text"
          :aria-label="row === 0 ? 'Eine Oktave höher' : 'Eine Oktave tiefer'"
          @click="shift(track.id, row === 0 ? 1 : -1)"
        >
          <UpIcon v-if="row === 0" class="size-4" aria-hidden="true" />
          <DownIcon v-else class="size-4" aria-hidden="true" />
        </button>
        <span class="w-9 text-right font-mono text-xs" :class="isBlackKey(pitch) ? 'text-text-muted' : 'text-text'">{{ noteName(pitch) }}</span>
      </div>
      <div class="flex gap-4">
        <div v-for="(group, g) in groups" :key="g" class="flex gap-1">
          <div v-for="start in group" :key="start" role="gridcell">
            <StepButton
              :track="track"
              :start="start"
              :pitch="pitch"
              compact
              :focused="focus.lane === lane(pitch) && focus.step === start"
              @focus="emit('focus', lane(pitch), start)"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
