<script setup lang="ts">
import { MousePointer2 as MousePointerIcon } from '@lucide/vue'

// The pointers of the others. They sit inside the canvas, so pan and zoom move them along;
// scaling by 1 / scale keeps arrow and name the same size at every zoom level.
defineProps<{ scale: number }>()
const { peers } = usePresence()
</script>

<template>
  <template v-for="peer in peers" :key="peer.connectionId">
    <div
      v-if="peer.cursor"
      class="pointer-events-none absolute left-0 top-0 origin-top-left"
      :style="{ transform: `translate(${peer.cursor.x}px, ${peer.cursor.y}px) scale(${1 / scale})` }"
    >
      <!-- -ml-1 -mt-1: the tip of the icon sits a little inside its box, this puts it on the exact point. -->
      <MousePointerIcon class="-ml-1 -mt-1 size-5" :fill="presenceColor(peer.connectionId)" color="white" :stroke-width="1.5" />
      <span
        class="ml-3 inline-block whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs text-white"
        :style="{ backgroundColor: presenceColor(peer.connectionId) }"
      >{{ peer.name }}</span>
    </div>
  </template>
</template>
