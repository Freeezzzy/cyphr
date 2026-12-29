<script setup lang="ts">
import { Copy as CopyIcon, FolderOpen as OpenIcon, MessageSquare as CommentIcon, Trash2 as TrashIcon, Volume2 as LoudIcon, VolumeX as MuteIcon, X as ClearIcon } from '@lucide/vue'

// On a touch screen: what can be done with the selected notes or clips, in place of the tools while
// something is selected. With a mouse, the keys and the right button do this.
withDefaults(defineProps<{ count: number; muted: boolean; canDuplicate?: boolean; canOpen?: boolean }>(), { canDuplicate: true })
defineEmits<{ remove: []; duplicate: []; mute: []; open: []; comment: []; clear: [] }>()
const BUTTON = 'flex h-11 shrink-0 items-center gap-1.5 rounded-sm px-2.5 text-sm hover:bg-raised disabled:opacity-40'
</script>

<template>
  <div role="toolbar" aria-label="Auswahl" class="flex items-center gap-0.5">
    <button :class="BUTTON" aria-label="Auswahl aufheben" @click="$emit('clear')">
      <ClearIcon class="size-4" aria-hidden="true" /><span class="font-mono text-xs tabular-nums" role="status">{{ count }}<span class="sr-only"> ausgewählt</span></span>
    </button>
    <button :class="BUTTON" @click="$emit('remove')">
      <TrashIcon class="size-4" aria-hidden="true" />Löschen
    </button>
    <button :class="BUTTON" :disabled="!canDuplicate" @click="$emit('duplicate')">
      <CopyIcon class="size-4" aria-hidden="true" />Duplizieren
    </button>
    <button :class="BUTTON" @click="$emit('mute')">
      <LoudIcon v-if="muted" class="size-4" aria-hidden="true" /><MuteIcon v-else class="size-4" aria-hidden="true" />{{ muted ? 'Laut' : 'Stumm' }}
    </button>
    <button v-if="canOpen" :class="BUTTON" @click="$emit('open')">
      <OpenIcon class="size-4" aria-hidden="true" />Pattern öffnen
    </button>
    <button v-if="canOpen" :class="BUTTON" @click="$emit('comment')">
      <CommentIcon class="size-4" aria-hidden="true" />Kommentieren
    </button>
  </div>
</template>
