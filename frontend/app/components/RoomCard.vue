<script setup lang="ts">
import { Pencil as PencilIcon, Trash2 as TrashIcon, UserPlus as UserPlusIcon } from '@lucide/vue'
import type { DeepReadonly } from 'vue'
import type { Room } from '~/types/room'

// One room in the overview, as a small device: name and tempo, its members, and in plain words
// who is in it right now. Members who are there are shown in their color, the others in grey.
const props = defineProps<{ room: DeepReadonly<Room> }>()
defineEmits<{ share: []; rename: []; remove: [] }>()

const live = computed(() => props.room.members.filter(member => props.room.live?.some(person => person.id === member.id)))
const firstName = (name: string) => name.split(' ')[0]
const liveText = computed(() => {
  const names = live.value.map(member => firstName(member.name))
  if (!names.length) return 'Gerade niemand da'
  if (names.length === 1) return `${names[0]} ist gerade da`
  return `${names.slice(0, -1).join(', ')} und ${names.at(-1)} sind gerade da`
})
</script>

<template>
  <li class="faceplate flex flex-col rounded-[6px] shadow-edge transition-transform duration-200 ease-out hover:-translate-y-0.5">
    <NuxtLink :to="`/rooms/${room.id}`" class="flex flex-1 flex-col gap-4 p-4">
      <span class="flex items-start justify-between gap-4">
        <span class="min-w-0">
          <span class="font-display block truncate pt-1 text-3xl">{{ room.name }}</span>
          <span class="mt-1 inline-flex items-baseline gap-1 rounded-sm bg-lcd px-1.5 py-0.5 font-mono text-xs tabular-nums text-led">{{ room.bpm }} <span class="silk text-[10px] leading-3 text-led/70">BPM</span></span>
        </span>
        <span class="flex shrink-0 -space-x-1.5">
          <PersonBadge
            v-for="member in room.members"
            :key="member.id"
            :name="member.name"
            :color-index="live.includes(member) ? member.colorIndex : undefined"
            class="ring-2 ring-device"
          />
        </span>
      </span>
      <span class="flex items-center gap-2 text-sm" :class="live.length ? 'text-text' : 'text-text-muted'">
        <span
          class="size-2 rounded-full"
          :class="live.length ? 'animate-pulse' : 'bg-led-off'"
          :style="live.length ? { backgroundColor: personColor(live[0]!.colorIndex), boxShadow: `0 0 8px ${personColor(live[0]!.colorIndex)}` } : undefined"
          aria-hidden="true"
        />
        {{ liveText }}
      </span>
    </NuxtLink>
    <div class="flex justify-end border-t px-1">
      <button class="flex size-11 items-center justify-center rounded-sm text-text-muted hover:bg-raised hover:text-text" :aria-label="`Jemanden zu ${room.name} einladen`" @click="$emit('share')">
        <UserPlusIcon class="size-4" />
      </button>
      <button class="flex size-11 items-center justify-center rounded-sm text-text-muted hover:bg-raised hover:text-text" :aria-label="`${room.name} umbenennen`" @click="$emit('rename')">
        <PencilIcon class="size-4" />
      </button>
      <button class="flex size-11 items-center justify-center rounded-sm text-text-muted hover:bg-raised hover:text-destructive" :aria-label="`${room.name} löschen`" @click="$emit('remove')">
        <TrashIcon class="size-4" />
      </button>
    </div>
  </li>
</template>
