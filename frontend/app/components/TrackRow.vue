<script setup lang="ts">
import { Volume2 as SoundIcon, VolumeX as MutedIcon } from '@lucide/vue'
import type { Peer } from '~/types/live'
import type { Track } from '~/types/room'

// One instrument line: its head (name, personal mute) and its steps, in groups of four (one beat each).
// The playhead is set from outside as data-now (see useTransport), so this row does not re-render per step.
const props = defineProps<{ track: Track; focusedStep: number | null; hovers: Record<number, Peer> }>()
const emit = defineEmits<{ focus: [start: number] }>()

const { notes, setStep } = useRoom()
const { muted, toggleMute } = useTransport()

const groups = computed(() => {
  const steps = [...Array(props.track.steps).keys()]
  return Array.from({ length: Math.ceil(steps.length / 4) }, (_, i) => steps.slice(i * 4, i * 4 + 4))
})
const isMuted = computed(() => !!muted.value[props.track.id])
// Who is pointing at this track right now, each person once.
const pointing = computed(() => [...new Map(Object.values(props.hovers).map(peer => [peer.userId, peer])).values()])

function isOn(start: number) {
  return notes.value[stepKey(props.track.id, start)] !== undefined
}
</script>

<template>
  <div role="row" class="flex items-center gap-4">
    <div role="rowheader" class="sticky left-0 z-10 flex items-center gap-1 bg-surface pr-2">
      <button
        class="flex h-11 w-16 items-center gap-2 rounded-sm px-2 text-left hover:bg-raised sm:w-28"
        :aria-pressed="isMuted"
        :aria-label="`${track.name} ${isMuted ? 'wieder hören' : 'stummschalten'} (nur für dich)`"
        @click="toggleMute(track.id)"
      >
        <span class="min-w-0 flex-1 truncate font-mono text-xs uppercase sm:tracking-wider" :class="isMuted ? 'text-text-muted line-through' : ''">{{ track.name }}</span>
        <MutedIcon v-if="isMuted" class="hidden size-4 shrink-0 text-text-muted sm:block" aria-hidden="true" />
        <SoundIcon v-else class="hidden size-4 shrink-0 text-text-muted sm:block" aria-hidden="true" />
      </button>
      <div class="hidden w-5 -space-x-2 sm:flex" aria-hidden="true">
        <PersonBadge v-for="peer in pointing" :key="peer.userId" :name="peer.name" :color-index="peer.colorIndex" class="size-5! text-[10px]" />
      </div>
    </div>
    <div class="flex gap-4">
      <div v-for="(group, g) in groups" :key="g" class="flex gap-1">
        <div v-for="start in group" :key="start" role="gridcell">
          <button
            :data-track="track.id"
            :data-step="start"
            :tabindex="focusedStep === start ? 0 : -1"
            :aria-pressed="isOn(start)"
            :aria-label="`${track.name}, Schritt ${start + 1}`"
            class="block size-11 rounded-sm border transition-transform duration-100 active:scale-90"
            :class="isOn(start)
              ? 'border-text bg-text data-now:bg-white data-now:scale-90'
              : [start === 0 ? 'bg-downbeat' : 'bg-raised', 'border-line data-now:bg-playhead data-now:border-text']"
            :style="hovers[start] && { boxShadow: `0 0 0 2px var(--surface), 0 0 0 4px ${personColor(hovers[start].colorIndex)}` }"
            @click="setStep(track.id, start, !isOn(start))"
            @focus="emit('focus', start)"
          />
        </div>
      </div>
    </div>
  </div>
</template>
