<script setup lang="ts">
import { Redo2 as RedoIcon, Undo2 as UndoIcon } from '@lucide/vue'

// Undo and redo as arrows in the toolbar: on a phone there are no keys for it. Only my own changes (see useUndo).
const { undo, redo, canUndo, canRedo } = useUndoActions()
</script>

<template>
  <div role="group" aria-label="Eigene Änderungen" class="flex">
    <button class="flex size-10 items-center justify-center rounded-sm hover:bg-raised disabled:opacity-30 disabled:hover:bg-transparent pointer-coarse:size-11" :disabled="!canUndo" aria-label="Rückgängig" title="Rückgängig (Strg+Z) – nur deine eigenen Änderungen" @click="undo">
      <UndoIcon class="size-4" aria-hidden="true" />
    </button>
    <button class="flex size-10 items-center justify-center rounded-sm hover:bg-raised disabled:opacity-30 disabled:hover:bg-transparent pointer-coarse:size-11" :disabled="!canRedo" aria-label="Wiederherstellen" title="Wiederherstellen (Strg+Shift+Z)" @click="redo">
      <RedoIcon class="size-4" aria-hidden="true" />
    </button>
  </div>
</template>
