<script setup lang="ts">
import { Minus as MinusIcon, Plus as PlusIcon } from '@lucide/vue'

// The tempo belongs to the whole room: a change here is a change for everyone (the tooltip says so).
// On a phone there is no room for − and +: a tap on the number opens the number keys.
const { room, setBpm } = useRoom()
const MIN = 40
const MAX = 240

function change(bpm: number) {
  if (Number.isFinite(bpm)) setBpm(Math.round(Math.min(MAX, Math.max(MIN, bpm))))
}
</script>

<template>
  <div v-if="room" class="flex items-center" title="Tempo – gilt für alle im Raum">
        <button class="flex h-10 w-8 items-center justify-center rounded-sm hover:bg-raised pointer-coarse:size-11 max-lg:pointer-coarse:hidden" aria-label="Tempo verringern" @click="change(room.bpm - 1)">
      <MinusIcon class="size-4" />
    </button>
    <!-- The display window: dark glass, red digits, like the LED of the playhead. -->
    <label class="flex h-10 items-baseline gap-1.5 rounded-sm bg-lcd px-2.5 pt-2 shadow-[inset_0_2px_4px_rgb(0_0_0/0.6)]">
      <span class="sr-only">Tempo in BPM, gilt für alle im Raum</span>
      <input
        type="number"
        inputmode="numeric"
        :min="MIN"
        :max="MAX"
        :value="room.bpm"
        class="w-12 bg-transparent text-right font-mono text-xl font-medium leading-none tabular-nums text-led focus-visible:outline-led [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        @change="change(Number(($event.target as HTMLInputElement).value))"
      >
      <span class="silk text-led/70 max-lg:hidden" aria-hidden="true">BPM</span>
    </label>
    <button class="flex h-10 w-8 items-center justify-center rounded-sm hover:bg-raised pointer-coarse:size-11 max-lg:pointer-coarse:hidden" aria-label="Tempo erhöhen" @click="change(room.bpm + 1)">
      <PlusIcon class="size-4" />
    </button>
  </div>
</template>
