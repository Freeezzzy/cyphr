<script setup lang="ts">
import { Minus as MinusIcon, Plus as PlusIcon, Users as UsersIcon } from '@lucide/vue'

// The tempo belongs to the whole room: the people icon says that a change here is a change for everyone.
const { room, setBpm } = useRoom()
const MIN = 40
const MAX = 240

function change(bpm: number) {
  if (Number.isFinite(bpm)) setBpm(Math.round(Math.min(MAX, Math.max(MIN, bpm))))
}
</script>

<template>
  <div v-if="room" class="flex items-center rounded-sm border bg-device shadow-edge" title="Tempo – gilt für alle im Raum">
    <UsersIcon class="ml-3 hidden size-4 text-text-muted sm:block" aria-hidden="true" />
    <button class="flex size-11 items-center justify-center rounded-sm hover:bg-raised" aria-label="Tempo verringern" @click="change(room.bpm - 1)">
      <MinusIcon class="size-4" />
    </button>
    <label class="flex items-baseline gap-1">
      <span class="sr-only">Tempo in BPM, gilt für alle im Raum</span>
      <input
        type="number"
        :min="MIN"
        :max="MAX"
        :value="room.bpm"
        class="w-12 bg-transparent text-center font-mono text-2xl font-medium tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        @change="change(Number(($event.target as HTMLInputElement).value))"
      >
      <span class="font-mono text-xs text-text-muted" aria-hidden="true">BPM</span>
    </label>
    <button class="flex size-11 items-center justify-center rounded-sm hover:bg-raised" aria-label="Tempo erhöhen" @click="change(room.bpm + 1)">
      <PlusIcon class="size-4" />
    </button>
  </div>
</template>
