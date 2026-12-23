<script setup lang="ts">
import { ChevronLeft as BackIcon } from '@lucide/vue'

// The toolbar across the top, as in FL Studio. First row: back, logo, the menu bar, then PAT/SONG and
// playing, the tempo and the time display; the people in the room on the right (me first and labeled
// "Du", so it is clear which color is mine; every other person once, even with several windows open).
// Second row: the room's name, the window buttons and the pattern I work on.
// Below lg everything fits one row: no window buttons, and the pattern picker moves up.
const { room } = useRoom()
const { peers } = usePresence()
const { user } = useAuth()
const { status } = useLive()
const { floating: wide } = useWindows()

const me = computed(() => room.value?.members.find(member => member.id === user.value?.id))
const others = computed(() => [...new Map(Object.values(peers.value).filter(peer => peer.userId !== user.value?.id).map(peer => [peer.userId, peer])).values()])
const STATUS_TEXT = { connecting: 'Verbinde …', closed: 'Getrennt – verbinde neu …', open: '' }
</script>

<template>
  <header class="whitespace-nowrap border-b bg-titlebar">
    <div class="flex flex-wrap items-center gap-x-2 gap-y-1.5 px-2 py-1.5 lg:gap-x-3">
      <div class="flex items-center gap-1">
        <NuxtLink to="/" class="flex size-10 items-center justify-center rounded-sm hover:bg-raised pointer-coarse:size-11" aria-label="Zurück zu allen Räumen">
          <BackIcon class="size-5" />
        </NuxtLink>
        <CyphrMark small class="hidden xl:flex" />
        <MenuBar class="lg:ml-2" />
      </div>
      <TransportBar />
      <BpmControl />
      <SongTime class="hidden md:flex" />
      <PatternPicker v-if="!wide" />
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
    </div>
    <div v-if="wide" class="flex items-center gap-3 border-t border-border px-2 py-1">
      <h1 class="w-52 truncate pl-2 text-sm font-semibold">
        {{ room?.name }}
      </h1>
      <WindowButtons />
      <PatternPicker />
    </div>
    <h1 v-else class="sr-only">
      {{ room?.name }}
    </h1>
  </header>
</template>
