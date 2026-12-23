<script setup lang="ts">
// A docked side panel next to the workspace, as the browser in FL Studio. Its inner edge can be
// dragged to make it wider or narrower (see useDragWidth). From lg it sits next to the workspace,
// below lg it opens over it, under the title bar.
const props = defineProps<{ side: 'left' | 'right'; label: string; name: string; start: number }>()
const open = defineModel<boolean>('open', { required: true })
const { width, drag, onKey, reset } = useDragWidth(props.name, props.start, props.side)
</script>

<template>
  <div
    v-show="open"
    class="absolute bottom-0 top-8 z-20 flex shadow-edge max-lg:pointer-coarse:top-11 lg:relative lg:top-0 lg:shadow-none"
    :class="side === 'left' ? 'left-0 border-r' : 'right-0 border-l'"
    @keydown.escape="open = false"
  >
    <div class="flex min-w-0 flex-1 flex-col" :style="{ width: `${width}px` }">
      <slot />
    </div>
    <WidthHandle :label="label" :width="width" :class="side === 'left' ? '-right-1' : '-left-1'" @drag="drag" @key="onKey" @reset="reset" />
  </div>
</template>
