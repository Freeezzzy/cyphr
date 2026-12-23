<script setup lang="ts">
// The edge of a panel that changes its width (see useDragWidth): a thin strip to drag, or to focus
// and move with the arrow keys.
defineProps<{ label: string; width: number }>()
defineEmits<{ drag: [PointerEvent]; key: [KeyboardEvent]; reset: [] }>()
</script>

<template>
  <div
    role="separator"
    tabindex="0"
    aria-orientation="vertical"
    :aria-label="`Breite: ${label}`"
    :aria-valuenow="width"
    :aria-valuemin="MIN_WIDTH"
    :aria-valuemax="MAX_WIDTH"
    title="Ziehen ändert die Breite"
    class="absolute inset-y-0 z-10 w-2 cursor-ew-resize touch-none hover:bg-line/60 focus-visible:bg-line"
    @pointerdown="$emit('drag', $event)"
    @keydown="$emit('key', $event)"
    @dblclick="$emit('reset')"
  />
</template>
