<script setup lang="ts">
import type { Track } from '~/types/room'

// The piano roll window: one melodic track of the pattern I work on, one row per pitch from C7 down to C2,
// with a drawn keyboard on the left. Several notes on one step make a chord. It opens around C4.
// Rows are lanes of the same keyboard grid as the channel rack (see useGridFocus).
const HIGHEST = 96
const LOWEST = 36
const PITCHES = Array.from({ length: HIGHEST - LOWEST + 1 }, (_, i) => HIGHEST - i)

const { tracks } = useRoom()
const { trackId } = useRoll()
const melodic = computed(() => tracks.value.filter(track => isMelodic(track.sound)))
const track = computed<Track | undefined>(() => melodic.value.find(t => t.id === trackId.value) ?? melodic.value[0])
const lane = (pitch: number) => `${track.value?.id}:${pitch}`
const { focus, set, onKeydown } = useGridFocus(() => lane(DEFAULT_PITCH))

const groups = computed(() => {
  const steps = [...Array(track.value?.steps ?? 0).keys()]
  return Array.from({ length: Math.ceil(steps.length / 4) }, (_, i) => steps.slice(i * 4, i * 4 + 4))
})

// Open with the octave above C4 at the top, so C4 and the notes around it are in view.
const grid = ref<HTMLElement>()
watch(() => track.value?.id, async () => {
  await nextTick()
  grid.value?.querySelector(`[data-pitch="${DEFAULT_PITCH + 12}"]`)?.scrollIntoView({ block: 'start', inline: 'nearest' })
}, { immediate: true })
</script>

<template>
  <div class="flex min-h-full flex-col [--pad:2rem] pointer-coarse:[--pad:2.75rem]">
    <p v-if="!track" class="max-w-[60ch] p-4 text-sm text-text-muted">
      In diesem Pattern gibt es noch keine Spur mit Tönen. Leg im Browser links Piano, Synth Lead oder Synth Pad als Spur an, dann spielst du hier Melodien und Akkorde.
    </p>
    <template v-else>
      <div class="sticky left-0 top-0 z-30 flex items-center gap-3 border-b bg-panel px-3 py-2">
        <label class="flex items-center gap-2 text-sm">
          <span class="text-text-muted">Spur</span>
          <select :value="track.id" class="h-9 rounded-sm border border-line bg-surface px-2 pointer-coarse:h-11" @change="trackId = ($event.target as HTMLSelectElement).value">
            <option v-for="t in melodic" :key="t.id" :value="t.id">{{ t.name }}</option>
          </select>
        </label>
      </div>
      <div ref="grid" role="grid" :aria-label="`Piano Roll ${track.name}`" class="flex w-max flex-col gap-px p-3" @keydown="onKeydown">
        <div v-for="pitch in PITCHES" :key="pitch" role="row" :data-pitch="pitch" class="flex items-center gap-3 scroll-mt-16">
          <div
            role="rowheader"
            class="sticky left-0 z-10 flex h-6 w-16 shrink-0 items-center justify-end rounded-r-sm pr-1.5 font-mono text-[10px] pointer-coarse:h-8"
            :class="isBlackKey(pitch) ? 'bg-[linear-gradient(to_right,var(--lcd)_65%,var(--text)_65%)] text-text-muted' : 'bg-text text-on-text'"
          >
            <span :class="pitch % 12 !== 0 && 'sr-only'">{{ noteName(pitch) }}</span>
          </div>
          <div class="flex gap-2">
            <div v-for="(group, g) in groups" :key="g" class="flex gap-0.5">
              <div v-for="start in group" :key="start" role="gridcell">
                <StepButton
                  :track="track"
                  :start="start"
                  :pitch="pitch"
                  compact
                  :focused="focus.lane === lane(pitch) && focus.step === start"
                  @focus="set(lane(pitch), start)"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="sticky bottom-0 left-0 bg-panel px-3 pb-2">
        <SuggestionBar :track="track" />
      </div>
    </template>
  </div>
</template>
