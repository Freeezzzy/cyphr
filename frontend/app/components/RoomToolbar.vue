<script setup lang="ts">
import { ChevronLeft as BackIcon } from '@lucide/vue'

// The toolbar across the top, as in FL Studio: back, the room and the menu bar on the left, then playing,
// tempo, the pattern I work on and the window buttons, the people in the room on the right. Me first and labeled "Du",
// so it is clear which color is mine. Every other person once, even with several windows open.
const { room } = useRoom()
const { peers } = usePresence()
const { user } = useAuth()
const { status } = useLive()

const me = computed(() => room.value?.members.find(member => member.id === user.value?.id))
const others = computed(() => [...new Map(Object.values(peers.value).filter(peer => peer.userId !== user.value?.id).map(peer => [peer.userId, peer])).values()])
const STATUS_TEXT = { connecting: 'Verbinde …', closed: 'Getrennt – verbinde neu …', open: '' }
</script>

<template>
  <header class="flex flex-wrap items-center gap-x-2 gap-y-1.5 whitespace-nowrap border-b bg-titlebar px-2 py-1.5 lg:gap-x-3">
    <div class="flex min-w-0 items-center gap-1">
      <NuxtLink to="/" class="flex size-10 items-center justify-center rounded-sm hover:bg-raised pointer-coarse:size-11" aria-label="Zurück zu allen Räumen">
        <BackIcon class="size-5" />
      </NuxtLink>
      <CyphrMark small class="hidden lg:flex" />
      <h1 class="sr-only min-w-0 max-w-48 truncate pl-1 text-sm md:not-sr-only font-semibold lg:ml-2 lg:border-l lg:border-line lg:pl-3">
        {{ room?.name }}
      </h1>
      <MenuBar class="lg:ml-1" />
    </div>
    <div class="flex items-center gap-2 lg:gap-3">
      <TransportBar />
      <BpmControl />
      <PatternPicker />
      <WindowButtons />
    </div>
    <div class="ml-auto flex items-center gap-2">
      <p v-if="status !== 'open'" class="text-xs text-text-muted" role="status">
        {{ STATUS_TEXT[status] }}
      </p>
      <ul class="flex items-center gap-1.5" aria-label="Gerade im Raum">
        <li v-if="me" class="flex items-center gap-1.5 pr-1">
          <PersonBadge :name="me.name" :color-index="me.colorIndex" you class="size-7!" />
          <span class="hidden text-xs text-text-muted lg:inline" aria-hidden="true">Du</span>
        </li>
        <li v-for="peer in others" :key="peer.userId">
          <PersonBadge :name="peer.name" :color-index="peer.colorIndex" class="size-7!" />
        </li>
      </ul>
    </div>
  </header>
</template>
