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
  <div v-if="room" class="flex items-center gap-1" title="Tempo – gilt für alle im Raum">
    <UsersIcon class="mr-1 hidden size-4 text-text-muted sm:block" aria-hidden="true" />
    <button class="flex size-11 items-center justify-center rounded-sm hover:bg-raised" aria-label="Tempo verringern" @click="change(room.bpm - 1)">
      <MinusIcon class="size-4" />
    </button>
    <!-- The display window: dark glass, red digits, like the LED of the playhead. -->
    <label class="flex h-12 items-baseline gap-1.5 rounded-sm bg-lcd px-3 pt-2.5 shadow-[inset_0_2px_4px_rgb(0_0_0/0.6)]">
      <span class="sr-only">Tempo in BPM, gilt für alle im Raum</span>
      <input
        type="number"
        :min="MIN"
        :max="MAX"
        :value="room.bpm"
        class="w-14 bg-transparent text-right font-mono text-2xl font-medium leading-none tabular-nums text-led focus-visible:outline-led [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        @change="change(Number(($event.target as HTMLInputElement).value))"
      >
      <span class="silk text-led/70" aria-hidden="true">BPM</span>
    </label>
    <button class="flex size-11 items-center justify-center rounded-sm hover:bg-raised" aria-label="Tempo erhöhen" @click="change(room.bpm + 1)">
      <PlusIcon class="size-4" />
    </button>
  </div>
</template>
