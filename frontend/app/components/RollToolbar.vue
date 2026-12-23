<script setup lang="ts">
import { ChartNoAxesColumn as VelocityIcon } from '@lucide/vue'
import type { useRollEditor } from '~/composables/useRollEditor'
import type { Track } from '~/types/room'

// The toolbar of the piano roll: which track it shows, and the tools. On a touch screen the
// SelectionBar takes the place of the tools while notes are selected, and a button shows the
// velocity lane. lockedBy: the owner's name if I can only suggest on this track.
const props = defineProps<{ track: Track; melodic: Track[]; editor: ReturnType<typeof useRollEditor>; lockedBy?: string }>()
const velocity = defineModel<boolean>('velocity', { required: true })
const { trackId } = useRoll()
const { coarse, compact } = useWindows()
const tool = useRollTool()
const { selected } = props.editor
const { mine, allMuted, canDuplicate, remove, duplicate, toggleMute, clear } = useRollSelection(toRef(props, 'track'), props.editor)
</script>

<template>
  <div class="flex items-center text-sm" :class="compact ? 'gap-x-1' : 'sticky left-0 w-max max-w-[100cqw] flex-wrap gap-x-4 gap-y-1 px-3 py-2'">
    <label class="flex items-center gap-2">
      <span class="text-text-muted" :class="compact && 'sr-only'">Spur</span>
      <select :value="track.id" class="h-9 rounded-sm border border-line bg-surface px-2 pointer-coarse:h-11 pointer-coarse:text-base" :class="compact && 'w-24'" @change="trackId = ($event.target as HTMLSelectElement).value">
        <option v-for="t in melodic" :key="t.id" :value="t.id">{{ t.name }}</option>
      </select>
    </label>
    <span v-if="lockedBy !== undefined" class="text-text-muted">Gesperrt von {{ lockedBy }}: deine {{ coarse ? 'Noten' : 'Klicks' }} werden Vorschläge.</span>
    <EditTools v-else-if="!coarse || !selected.size" v-model="tool" :tools="ROLL_TOOLS" />
    <SelectionBar
      v-else-if="mine"
      :class="compact && 'absolute inset-0 z-10 overflow-x-auto bg-titlebar px-2'"
      :count="selected.size"
      :muted="allMuted"
      :can-duplicate="canDuplicate"
      @remove="remove"
      @duplicate="duplicate"
      @mute="toggleMute"
      @clear="clear"
    />
    <button
      v-if="coarse"
      class="flex size-11 shrink-0 items-center justify-center rounded-sm text-text-muted hover:bg-raised aria-pressed:bg-raised aria-pressed:text-text"
      :aria-pressed="velocity"
      aria-label="Velocity (Anschlagstärke) zeigen"
      @click="velocity = !velocity"
    >
      <VelocityIcon class="size-4" aria-hidden="true" />
    </button>
  </div>
</template>
