<script setup lang="ts">
import { useLocalStorage } from '@vueuse/core'
import { X as CloseIcon } from '@lucide/vue'
import type { WindowId } from '~/composables/useWindows'

// On a touch screen: the gestures of the window on top, until I close the hint. Once per window;
// afterwards they can be read under Hilfe → Gesten und Tastenkürzel.
const { top } = useWindows()
const seen = useLocalStorage<WindowId[]>('cyphr-touch-hints', [])
const TEXTS: Record<WindowId, string> = {
  rack: 'Tippen setzt einen Ton, Wischen scrollt, Halten und Ziehen malt mehrere. „Radieren“ löscht beim Drüberwischen. Halte einen Spurnamen für sein Menü.',
  roll: 'Tippen setzt eine Note oder wählt eine aus, Wischen scrollt. Halten und Ziehen verschiebt. Der Radiergummi oben löscht beim Drüberwischen. Zwei Finger zoomen.',
  song: 'Tippen setzt das Pattern oder wählt einen Clip aus, Wischen scrollt. Halten und Ziehen verschiebt. Der Radiergummi oben löscht beim Drüberwischen. Zwei Finger zoomen.',
}
</script>

<template>
  <div v-if="!seen.includes(top)" role="note" class="absolute bottom-2 left-1/2 z-40 flex w-max max-w-[min(100%-1rem,34rem)] -translate-x-1/2 items-center gap-1 rounded-sm border bg-panel pl-3 text-sm shadow-edge">
    <p class="py-1.5">{{ TEXTS[top] }}</p>
    <button class="flex size-11 shrink-0 items-center justify-center rounded-sm hover:bg-raised" aria-label="Hinweis schließen" @click="seen = [...seen, top]">
      <CloseIcon class="size-4" aria-hidden="true" />
    </button>
  </div>
</template>
