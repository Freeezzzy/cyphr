<script setup lang="ts">
import type { CanvasObjectEmits, StickyNoteObject } from '~/types/canvas-object'
import { Sparkles as SparklesIcon } from '@lucide/vue'

const props = defineProps<{ object: StickyNoteObject; selected: boolean; editing: boolean }>()
// Only sticky notes can be summarized, so this event is theirs alone.
const emit = defineEmits<CanvasObjectEmits & { summarize: [] }>()

// A sticky note only grows downwards when its text needs more room.
function onOverflow(height: number) {
  const { x, y, width } = props.object
  emit('resize', { x, y, width, height })
}
</script>

<template>
  <ContextMenu>
    <ContextMenuTrigger as-child>
      <CanvasObjectFrame
        :object="object"
        :selected="selected"
        :editing="editing"
        :class="STICKY_NOTE_COLORS[object.color]"
        class="shadow-md"
        @grab="(event, mode) => emit('grab', event, mode)"
        @edit="emit('edit')"
      >
        <EditableText
          :text="object.text"
          :editing="editing"
          :font-size="object.fontSize"
          :bold="object.bold"
          class="p-4"
          @text="text => emit('text', text)"
          @edit-end="emit('editEnd')"
          @overflow="onOverflow"
        />
      </CanvasObjectFrame>
    </ContextMenuTrigger>
    <ContextMenuContent>
      <!-- An empty note has nothing to summarize. -->
      <ContextMenuItem :disabled="!object.text.trim()" @select="emit('summarize')">
        <SparklesIcon />
        Zusammenfassen
      </ContextMenuItem>
    </ContextMenuContent>
  </ContextMenu>
</template>
