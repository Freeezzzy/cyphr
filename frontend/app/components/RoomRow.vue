<script setup lang="ts">
import { Pencil as PencilIcon, Trash2 as TrashIcon, UserPlus as UserPlusIcon } from '@lucide/vue'
import type { DeepReadonly } from 'vue'
import type { Room } from '~/types/room'

// One room in the overview, as one line of a list: name, tempo, its members, and in plain words
// who is in it right now. Members who are there are shown in their color, the others in grey.
// The name is the link; it stretches over the whole line, the buttons lie on top of it.
const props = defineProps<{ room: DeepReadonly<Room> }>()
defineEmits<{ share: []; rename: []; remove: [] }>()
const { user } = useAuth()
// Only the creator may delete the room (the server checks the same). They joined first and have the first color.
const mayDelete = computed(() => props.room.members.find(member => member.colorIndex === 0)?.id === user.value?.id)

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
  <li class="relative grid h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b px-3 hover:bg-raised sm:grid-cols-[minmax(0,1fr)_4.5rem_7rem_minmax(0,14rem)_auto]">
    <NuxtLink :to="`/rooms/${room.id}`" class="truncate font-semibold after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-text">
      {{ room.name }}
    </NuxtLink>
    <span class="hidden w-fit items-baseline gap-1 rounded-sm bg-lcd px-1.5 py-0.5 font-mono text-xs tabular-nums text-led sm:inline-flex">
      {{ room.bpm }} <span class="silk text-[10px] leading-3 text-led/70">BPM</span>
    </span>
    <span class="hidden -space-x-1.5 sm:flex">
      <PersonBadge
        v-for="member in room.members"
        :key="member.id"
        :name="member.name"
        :color-index="live.includes(member) ? member.colorIndex : undefined"
        class="size-7! ring-2 ring-panel"
      />
    </span>
    <span class="hidden items-center gap-2 truncate text-sm sm:flex" :class="live.length ? 'text-text' : 'text-text-muted'">
      <span
        class="size-2 shrink-0 rounded-full"
        :class="live.length ? 'animate-pulse' : 'bg-led-off'"
        :style="live.length ? { backgroundColor: personColor(live[0]!.colorIndex), boxShadow: `0 0 8px ${personColor(live[0]!.colorIndex)}` } : undefined"
        aria-hidden="true"
      />
      <span class="truncate">{{ liveText }}</span>
    </span>
    <span class="relative flex">
      <button class="flex size-10 items-center justify-center rounded-sm text-text-muted hover:bg-surface hover:text-text pointer-coarse:size-11" :aria-label="`Jemanden zu ${room.name} einladen`" title="Einladen" @click="$emit('share')">
        <UserPlusIcon class="size-4" />
      </button>
      <button class="flex size-10 items-center justify-center rounded-sm text-text-muted hover:bg-surface hover:text-text pointer-coarse:size-11" :aria-label="`${room.name} umbenennen`" title="Umbenennen" @click="$emit('rename')">
        <PencilIcon class="size-4" />
      </button>
      <button v-if="mayDelete" class="flex size-10 items-center justify-center rounded-sm text-text-muted hover:bg-surface hover:text-destructive pointer-coarse:size-11" :aria-label="`${room.name} löschen`" title="Löschen" @click="$emit('remove')">
        <TrashIcon class="size-4" />
      </button>
      <span v-else class="size-10 pointer-coarse:size-11" />
    </span>
  </li>
</template>
