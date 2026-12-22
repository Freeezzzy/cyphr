<script setup lang="ts">
// A round profile picture, or the first letter if there is none.
// With a color, it gets a ring in that color (the color of the person's pointer).
defineProps<{ name: string; avatarUrl?: string; color?: string }>()
</script>

<template>
  <img
    v-if="avatarUrl"
    referrerpolicy="no-referrer"
    :src="avatarUrl"
    :alt="name"
    class="size-8 rounded-full"
    :style="color && { outline: `2px solid ${color}`, outlineOffset: '2px' }"
  >
  <span
    v-else
    class="flex size-8 items-center justify-center rounded-full text-sm"
    :class="color ? 'text-white' : 'bg-muted'"
    :style="color && { backgroundColor: color, outline: `2px solid ${color}`, outlineOffset: '2px' }"
  >{{ name[0] }}</span>
</template>
