<script setup lang="ts">
// The word mark: four lit pads in the four person colors, one for each seat in a room, and the name.
</script>

<template>
  <span class="flex items-center gap-2.5">
    <span class="grid grid-cols-2 gap-0.5" aria-hidden="true">
      <span v-for="i in 4" :key="i" class="size-2.5 rounded-[1px]" :style="{ backgroundColor: personColor(i - 1) }" />
    </span>
    <span class="text-xl font-semibold tracking-tight">Cyphr</span>
  </span>
</template>
