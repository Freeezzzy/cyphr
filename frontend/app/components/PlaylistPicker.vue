<script setup lang="ts">
// The pattern picker on the left of the playlist, as in FL Studio: the pattern list (see PatternList),
// its right edge can be dragged to make it wider or narrower. Shown or hidden from the playlist's
// toolbar or the menu (Ansicht → Pattern-Liste in der Playlist).
const { width, drag, onKey, reset } = useDragWidth('picker', 200)
</script>

<template>
  <div class="relative flex shrink-0 border-r" :style="{ width: `${width}px` }">
    <PatternList />
    <WidthHandle label="Pattern-Liste" :width="width" class="-right-1" @drag="drag" @key="onKey" @reset="reset" />
  </div>
</template>
