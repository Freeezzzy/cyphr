<script setup lang="ts">
import { Library as BrowserIcon } from '@lucide/vue'
import type { WindowId } from '~/composables/useWindows'

// Below 1024 px a window fills the workspace; its title bar then switches between the windows like tabs,
// and opens the sound browser over them.
defineProps<{ current: WindowId }>()
const { browserOpen, compact, show } = useWindows()
</script>

<template>
  <button
    class="mr-1 flex shrink-0 size-7 items-center justify-center rounded-sm hover:bg-raised aria-expanded:bg-raised pointer-coarse:size-11"
    :aria-expanded="browserOpen"
    aria-label="Sounds"
    title="Sounds (Alt+F8)"
    @click="browserOpen = !browserOpen"
  >
    <BrowserIcon class="size-4" aria-hidden="true" />
  </button>
  <div role="tablist" aria-label="Fenster" class="flex h-full shrink-0 items-end gap-0.5">
    <button
      v-for="tab in WINDOWS"
      :key="tab.id"
      role="tab"
      :aria-label="tab.label"
      :aria-selected="current === tab.id"
      class="silk h-full px-2.5 text-text-muted hover:text-text aria-selected:bg-panel aria-selected:text-text"
      @click="show(tab.id)"
    >
      {{ compact ? tab.short : tab.label }}
    </button>
  </div>
</template>
