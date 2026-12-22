<script setup lang="ts">
// What the others have selected: the same ring as my own selection, in their color,
// but without the corner handles, because only they can resize it.
const { objects } = useBoard()
const { peers } = usePresence()

const selections = computed(() => Object.values(peers.value).flatMap((peer) => {
  const object = objects.value.find(object => object.id === peer.selectedId)
  return object ? [{ connectionId: peer.connectionId, object }] : []
}))
</script>

<template>
  <div
    v-for="{ connectionId, object } in selections"
    :key="connectionId"
    class="pointer-events-none absolute"
    :style="{
      left: `${object.x}px`,
      top: `${object.y}px`,
      width: `${object.width}px`,
      height: `${object.height}px`,
      boxShadow: `0 0 0 2px ${presenceColor(connectionId)}`,
    }"
  />
</template>
