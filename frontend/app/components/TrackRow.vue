<script setup lang="ts">
import { ChevronDown as OpenIcon, Volume2 as SoundIcon, VolumeX as MutedIcon } from '@lucide/vue'
import type { Peer } from '~/types/live'
import type { Track } from '~/types/room'

// One instrument line: its head (owner, name with personal mute, who is pointing here)
// and its steps, in groups of four (one beat each). A melodic track shows its steps folded
// (lit = any note) and opens its piano roll below.
const props = defineProps<{ track: Track; focusedStep: number | null; hovers: Record<number, Peer> }>()
const emit = defineEmits<{ focus: [start: number] }>()

const roll = useRoll()
const melodic = computed(() => isMelodic(props.track.sound))
const rollOpen = computed(() => !!roll.open.value[props.track.id])

const { muted, toggleMute } = useTransport()
const { soundName } = useSounds()

const groups = computed(() => {
  const steps = [...Array(props.track.steps).keys()]
  return Array.from({ length: Math.ceil(steps.length / 4) }, (_, i) => steps.slice(i * 4, i * 4 + 4))
})
const isMuted = computed(() => !!muted.value[props.track.id])
// The sound only if it is not already the name, and the length: "Rimshot · 12" or "16 Steps".
const sub = computed(() => {
  const sound = soundName(props.track.sound)
  return sound === props.track.name ? `${props.track.steps} Steps` : `${sound} · ${props.track.steps}`
})
// Who is pointing at this track right now, each person once.
const pointing = computed(() => [...new Map(Object.values(props.hovers).map(peer => [peer.userId, peer])).values()])
</script>

<template>
  <div role="row" class="group flex items-center gap-4">
    <div role="rowheader" class="sticky left-0 z-10 flex w-36 shrink-0 items-center gap-1 bg-device sm:w-52 has-[[aria-expanded=true]]:z-30">
      <TrackOwner :track="track" />
      <button
        class="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-sm px-1.5 text-left hover:bg-raised sm:px-2"
        :aria-pressed="isMuted"
        :aria-label="`${track.name} ${isMuted ? 'wieder hören' : 'stummschalten'} (nur für dich)`"
        :title="`${track.name} · ${soundName(track.sound)} · ${track.steps} Steps`"
        @click="toggleMute(track.id)"
      >
        <span class="flex min-w-0 flex-1 flex-col">
          <span class="truncate text-[13px] font-semibold leading-5 sm:text-[15px]" :class="isMuted && 'text-text-muted line-through'">{{ track.name }}</span>
          <span class="silk hidden truncate text-[10px] text-text-muted sm:block">{{ sub }}</span>
        </span>
        <MutedIcon v-if="isMuted" class="size-4 shrink-0 text-text-muted" aria-hidden="true" />
        <SoundIcon v-else class="hidden size-4 shrink-0 text-text-muted opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 sm:block" aria-hidden="true" />
      </button>
      <button
        v-if="melodic"
        class="flex size-8 shrink-0 items-center justify-center rounded-sm text-text-muted hover:bg-raised hover:text-text"
        :aria-expanded="rollOpen"
        :aria-label="`Pianoroll ${track.name} ${rollOpen ? 'schließen' : 'öffnen'}`"
        @click="roll.toggle(track.id)"
      >
        <OpenIcon class="size-4 transition-transform duration-200 ease-out" :class="rollOpen && 'rotate-180'" aria-hidden="true" />
      </button>
      <div class="hidden w-5 -space-x-2 sm:flex" aria-hidden="true">
        <PersonBadge v-for="peer in pointing" :key="peer.userId" :name="peer.name" :color-index="peer.colorIndex" class="size-5! text-[10px]" />
      </div>
    </div>
    <div class="flex gap-4">
      <div v-for="(group, g) in groups" :key="g" class="flex gap-1">
        <div v-for="start in group" :key="start" role="gridcell">
          <StepButton
            :track="track"
            :start="start"
            :summary="melodic"
            :focused="focusedStep === start"
            :hover="hovers[start]"
            @focus="emit('focus', start)"
            @expand="roll.show(track.id)"
          />
        </div>
      </div>
    </div>
    <div role="gridcell">
      <StepsControl :track="track" />
    </div>
  </div>
</template>
