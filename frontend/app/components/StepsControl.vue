<script setup lang="ts">
import { onClickOutside } from '@vueuse/core'
import { Minus as MinusIcon, Plus as PlusIcon } from '@lucide/vue'
import type { Track } from '~/types/room'

// The step tool at the end of a row: how many steps the track has in this pattern (1–64).
// Whoever may edit the track here may change it; for everyone else it is only shown.
const props = defineProps<{ track: Track }>()
const { setSteps } = usePatterns()
const { suggests } = useOwnership()
const MAX_STEPS = 64

const open = ref(false)
const root = ref<HTMLElement>()
onClickOutside(root, () => (open.value = false))
const editable = computed(() => !suggests(props.track))

function change(steps: number) {
  if (Number.isInteger(steps)) setSteps(props.track.id, Math.min(MAX_STEPS, Math.max(1, steps)))
}
</script>

<template>
  <div ref="root" class="relative shrink-0" @keydown.escape="open = false">
    <button
      class="flex h-11 min-w-11 items-center justify-center rounded-sm px-2 font-mono text-xs tabular-nums text-text-muted enabled:hover:bg-raised enabled:hover:text-text"
      :disabled="!editable"
      :aria-expanded="open"
      :aria-label="`${track.name}: ${track.steps} Steps${editable ? ', Länge ändern' : ''}`"
      :title="editable ? 'Steps in diesem Pattern' : 'Nur wer die Spur hier bearbeiten darf, ändert die Länge'"
      @click="open = !open"
    >
      {{ track.steps }}
    </button>
    <div v-if="open" class="absolute right-0 top-full z-20 mt-1 flex items-center rounded-sm border bg-panel p-1">
      <button class="flex size-11 items-center justify-center rounded-sm hover:bg-raised" aria-label="Ein Step weniger" :disabled="track.steps <= 1" @click="change(track.steps - 1)">
        <MinusIcon class="size-4" />
      </button>
      <label>
        <span class="sr-only">Steps von {{ track.name }} in diesem Pattern</span>
        <input
          type="number"
          min="1"
          :max="MAX_STEPS"
          :value="track.steps"
          class="w-12 bg-transparent text-center font-mono tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
          @change="change(Number(($event.target as HTMLInputElement).value))"
        >
      </label>
      <button class="flex size-11 items-center justify-center rounded-sm hover:bg-raised" aria-label="Ein Step mehr" :disabled="track.steps >= MAX_STEPS" @click="change(track.steps + 1)">
        <PlusIcon class="size-4" />
      </button>
    </div>
  </div>
</template>
