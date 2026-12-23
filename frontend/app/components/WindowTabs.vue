<script setup lang="ts">
import { Layers as PatternsIcon, Library as BrowserIcon } from '@lucide/vue'
import type { WindowId } from '~/composables/useWindows'

// Below 1024 px a window fills the workspace; its title bar then switches between the windows like tabs,
// and opens the sound browser and the pattern list over them.
defineProps<{ current: WindowId }>()
const { browserOpen, patternsOpen, show } = useWindows()
</script>

<template>
  <button
    class="mr-1 flex size-7 items-center justify-center rounded-sm hover:bg-raised aria-expanded:bg-raised pointer-coarse:size-9"
    :aria-expanded="browserOpen"
    aria-label="Sounds"
    title="Sounds (Alt+F8)"
    @click="browserOpen = !browserOpen"
  >
    <BrowserIcon class="size-4" aria-hidden="true" />
  </button>
  <div role="tablist" aria-label="Fenster" class="flex h-full items-end gap-0.5">
    <button
      v-for="tab in WINDOWS"
      :key="tab.id"
      role="tab"
      :aria-selected="current === tab.id"
      class="silk h-full px-2.5 text-text-muted hover:text-text aria-selected:bg-panel aria-selected:text-text"
      @click="show(tab.id)"
    >
      {{ tab.label }}
    </button>
  </div>
  <span class="flex-1" />
  <button
    class="flex size-7 items-center justify-center rounded-sm hover:bg-raised aria-expanded:bg-raised pointer-coarse:size-9"
    :aria-expanded="patternsOpen"
    aria-label="Pattern-Liste"
    title="Pattern-Liste"
    @click="patternsOpen = !patternsOpen"
  >
    <PatternsIcon class="size-4" aria-hidden="true" />
  </button>
</template>
