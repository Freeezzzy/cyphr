<script setup lang="ts">
import { Headphones as HeadphonesIcon } from '@lucide/vue'
import type { Track } from '~/types/room'

// Open suggestions of a locked track, right under it. The owner decides about all of them at once
// and can hear them first; everyone else sees that they are waiting.
const props = defineProps<{ track: Track }>()
const { room, suggestions } = useRoom()
const { ownerOf, isMine, resolve } = useOwnership()
const { preview, togglePreview } = useTransport()

const open = computed(() => Object.values(suggestions.value).filter(s => s.trackId === props.track.id))
const people = computed(() => [...new Set(open.value.map(s => s.userId))]
  .map(id => room.value?.members.find(member => member.id === id))
  .filter(member => member !== undefined))
const count = computed(() => (open.value.length === 1 ? '1 Änderung' : `${open.value.length} Änderungen`))
</script>

<template>
  <div v-if="open.length" role="row" class="sticky left-0 flex w-[min(100vw-1.5rem,40rem)] flex-wrap items-center gap-2 rounded-sm border border-dashed border-pad-edge bg-device px-2 py-1">
    <div role="gridcell" class="flex min-w-0 basis-full items-center gap-2 sm:flex-1 sm:basis-auto">
      <span class="flex -space-x-1.5">
        <PersonBadge v-for="person in people" :key="person.id" :name="person.name" :color-index="person.colorIndex" class="size-6! text-[10px]" />
      </span>
      <span class="text-sm">
        <template v-if="isMine(track)">{{ count }} vorgeschlagen für {{ track.name }}</template>
        <template v-else>{{ count }} für {{ track.name }} warten auf {{ ownerOf(track)?.name }}</template>
      </span>
    </div>
    <div v-if="isMine(track)" role="gridcell" class="flex flex-wrap items-center gap-1">
      <button class="flex h-11 items-center gap-1.5 rounded-sm px-3 text-sm hover:bg-raised" :aria-pressed="preview" @click="togglePreview">
        <HeadphonesIcon class="size-4" aria-hidden="true" />{{ preview ? 'Mithören an' : 'Mithören' }}
      </button>
      <button class="h-11 rounded-sm px-3 text-sm hover:bg-raised" @click="resolve(track, false)">
        Ablehnen
      </button>
      <button class="h-11 rounded-sm bg-text px-4 text-sm font-medium text-on-text hover:bg-text/85" @click="resolve(track, true)">
        Annehmen
      </button>
    </div>
  </div>
</template>
