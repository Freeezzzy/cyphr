<script setup lang="ts">
import { MessageSquare as CommentIcon } from '@lucide/vue'
import type { Target } from '~/types/room'

// The open comments on a track, pattern or clip: a speech bubble with their number, in the color of
// whoever commented last. A click opens them in the panel. Nothing to see without open comments.
const props = defineProps<{ kind: Target['kind']; targetId: string; name: string }>()
const { threads, authorOf } = useMessages()
const { openPlace } = useChatPanel()

const open = computed(() => threads.value.filter(t => t.target.kind === props.kind && t.target.id === props.targetId && !t.root.resolvedBy))
const color = computed(() => personColor(authorOf(open.value.at(-1)?.root.userId)?.colorIndex ?? -1))
const label = computed(() => `${open.value.length} ${open.value.length === 1 ? 'offener Kommentar' : 'offene Kommentare'} zu ${props.name}`)
</script>

<template>
  <button
    v-if="open.length"
    class="flex h-5 shrink-0 cursor-pointer items-center gap-0.5 rounded-sm px-1 font-mono text-[10px] text-on-text pointer-coarse:h-8 pointer-coarse:px-1.5"
    :style="{ backgroundColor: color }"
    :aria-label="label"
    :title="label"
    @pointerdown.stop
    @touchstart.stop
    @click.stop="openPlace({ kind, id: targetId })"
  >
    <CommentIcon class="size-3" aria-hidden="true" />{{ open.length }}
  </button>
</template>
