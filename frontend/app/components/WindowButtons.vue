<script setup lang="ts">
import { Layers as PatternsIcon, LayoutGrid as RackIcon, Library as BrowserIcon, ListMusic as SongIcon, Piano as RollIcon } from '@lucide/vue'

// The window buttons in the toolbar, as in FL Studio: each shows whether its window is open and
// toggles it like its key (F5, F6, F7; Alt+F8 for the sound browser), and the pattern list on the
// right. Only with floating windows (lg).
const { frames, top, browserOpen, patternsOpen, toggle } = useWindows()
const ICONS = { song: SongIcon, rack: RackIcon, roll: RollIcon }
</script>

<template>
  <div class="hidden items-center gap-0.5 rounded-sm border border-line bg-surface p-0.5 lg:flex" role="group" aria-label="Fenster">
    <button
      class="flex size-8 items-center justify-center rounded-[2px] text-text-muted hover:text-text aria-pressed:bg-raised aria-pressed:text-text"
      :aria-pressed="browserOpen"
      aria-label="Sound-Browser"
      title="Sound-Browser (Alt+F8)"
      @click="browserOpen = !browserOpen"
    >
      <BrowserIcon class="size-4" aria-hidden="true" />
    </button>
    <button
      v-for="w in WINDOWS"
      :key="w.id"
      class="relative flex size-8 items-center justify-center rounded-[2px] text-text-muted hover:text-text aria-pressed:bg-raised aria-pressed:text-text"
      :aria-pressed="!!frames?.[w.id].open"
      :aria-label="w.label"
      :title="`${w.label} (${w.key})`"
      @click="toggle(w.id)"
    >
      <component :is="ICONS[w.id]" class="size-4" aria-hidden="true" />
      <span v-if="frames?.[w.id].open && top === w.id" class="absolute inset-x-2 bottom-0.5 h-0.5 rounded-full bg-led" aria-hidden="true" />
    </button>
    <button
      class="flex size-8 items-center justify-center rounded-[2px] text-text-muted hover:text-text aria-pressed:bg-raised aria-pressed:text-text"
      :aria-pressed="patternsOpen"
      aria-label="Pattern-Liste"
      title="Pattern-Liste"
      @click="patternsOpen = !patternsOpen"
    >
      <PatternsIcon class="size-4" aria-hidden="true" />
    </button>
  </div>
</template>
