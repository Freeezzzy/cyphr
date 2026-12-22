<script setup lang="ts">
// A person as a round badge with their initials, in their room color.
// Initials always, never color alone: four colors are not enough for everyone (color blindness, a fifth person).
const props = defineProps<{ name: string; colorIndex?: number; you?: boolean }>()
const color = computed(() => (props.colorIndex === undefined ? 'var(--line)' : personColor(props.colorIndex)))
</script>

<template>
  <span
    class="inline-flex size-8 shrink-0 items-center justify-center rounded-full font-mono text-xs font-medium text-surface"
    :style="{ backgroundColor: color }"
    :title="you ? `${name} (du)` : name"
  >
    <span aria-hidden="true">{{ initials(name) }}</span>
    <span class="sr-only">{{ you ? `${name} (du)` : name }}</span>
  </span>
</template>
