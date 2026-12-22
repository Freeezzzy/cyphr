<script setup lang="ts">
import { ChevronLeft as BackIcon, Headphones as HeadphonesIcon, Play as PlayIcon, Square as StopIcon } from '@lucide/vue'

// Top of the room: where am I, who is here, and playing. Me first and labeled "Du",
// so it is clear which color is mine. Every other person once, even with several windows open.
const { room } = useRoom()
const { peers } = usePresence()
const { user } = useAuth()
const { status } = useLive()
const { playing, toggle } = useTransport()

const me = computed(() => room.value?.members.find(member => member.id === user.value?.id))
const others = computed(() => [...new Map(Object.values(peers.value).filter(peer => peer.userId !== user.value?.id).map(peer => [peer.userId, peer])).values()])
const STATUS_TEXT = { connecting: 'Verbinde …', closed: 'Getrennt – verbinde neu …', open: '' }
</script>

<template>
  <header class="border-b bg-panel">
    <div class="flex h-14 items-center gap-2 px-2 sm:px-4">
      <NuxtLink to="/" class="flex size-11 items-center justify-center rounded-sm hover:bg-raised" aria-label="Zurück zu allen Räumen">
        <BackIcon class="size-5" />
      </NuxtLink>
      <h1 class="min-w-0 flex-1 truncate text-base font-medium">
        {{ room?.name }}
      </h1>
      <p v-if="status !== 'open'" class="text-xs text-text-muted" role="status">
        {{ STATUS_TEXT[status] }}
      </p>
      <ul class="flex items-center gap-2" aria-label="Gerade im Raum">
        <li v-if="me" class="flex items-center gap-1.5">
          <PersonBadge :name="me.name" :color-index="me.colorIndex" you />
          <span class="text-xs text-text-muted" aria-hidden="true">Du</span>
        </li>
        <li v-for="peer in others" :key="peer.userId">
          <PersonBadge :name="peer.name" :color-index="peer.colorIndex" />
        </li>
      </ul>
    </div>
    <div class="flex h-16 items-center justify-between gap-2 border-t px-2 sm:px-4">
      <button
        class="flex h-12 items-center gap-3 rounded-sm bg-text pl-4 pr-5 text-surface hover:bg-white"
        :aria-pressed="playing"
        @click="toggle"
      >
        <StopIcon v-if="playing" class="size-5 fill-current" aria-hidden="true" />
        <PlayIcon v-else class="size-5 fill-current" aria-hidden="true" />
        <span class="text-sm font-medium">{{ playing ? 'Stopp' : 'Abspielen' }}</span>
        <span class="flex items-center gap-1 text-xs opacity-70">
          <HeadphonesIcon class="size-3.5" aria-hidden="true" /><span class="sr-only sm:not-sr-only">nur du hörst</span>
        </span>
      </button>
      <BpmControl />
    </div>
  </header>
</template>
