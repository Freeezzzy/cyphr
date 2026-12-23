<script setup lang="ts">
import { Eraser as DeleteIcon, PaintbrushVertical as PaintIcon, Pencil as DrawIcon, SquareDashed as SelectIcon, VolumeX as MuteIcon, ZoomIn as ZoomIcon } from '@lucide/vue'

// The tool buttons of the playlist and the piano roll, as in FL Studio's toolbars, with the hint of the
// tool I hold next to them (FL shows it in its hint bar). The letter in brackets chooses it by key.
// tools: the list with labels and hints (PLAYLIST_TOOLS or ROLL_TOOLS); v-model: the tool I hold.
// On a touch screen two fingers zoom, so the zoom tool is left out there; the hint too (it speaks of the mouse).
const props = defineProps<{ tools: typeof PLAYLIST_TOOLS }>()
const tool = defineModel<PlaylistTool>({ required: true })
const ICONS = { draw: DrawIcon, paint: PaintIcon, delete: DeleteIcon, mute: MuteIcon, select: SelectIcon, zoom: ZoomIcon }
const hint = computed(() => props.tools.find(t => t.id === tool.value)?.hint)
</script>

<template>
  <div class="flex items-center gap-0.5" role="radiogroup" aria-label="Werkzeug">
    <button
      v-for="t in tools"
      :key="t.id"
      role="radio"
      :aria-checked="tool === t.id"
      :aria-label="`${t.label} (${t.key})`"
      :title="`${t.label} (${t.key}) – ${t.hint}`"
      class="flex size-8 items-center justify-center rounded-sm text-text-muted hover:bg-raised hover:text-text aria-checked:bg-raised aria-checked:text-led pointer-coarse:size-11"
      :class="t.id === 'zoom' && 'pointer-coarse:hidden'"
      @click="tool = t.id"
    >
      <component :is="ICONS[t.id]" class="size-4" aria-hidden="true" />
    </button>
  </div>
  <p class="hidden min-w-0 flex-1 truncate text-text-muted md:pointer-fine:block" :title="hint" aria-live="polite">
    {{ hint }}
  </p>
</template>
