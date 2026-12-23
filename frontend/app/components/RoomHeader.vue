<script setup lang="ts">
import { ChevronLeft as BackIcon } from '@lucide/vue'

// Top of the room: where am I and who is here. Playing sits on the device itself (TransportBar). Me first and labeled "Du",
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
  <header>
    <div class="border-b">
      <div class="mx-auto flex h-20 max-w-[1200px] items-center gap-2 px-2 sm:px-6">
        <NuxtLink to="/" class="flex size-11 items-center justify-center rounded-sm hover:bg-raised" aria-label="Zurück zu allen Räumen">
          <BackIcon class="size-5" />
        </NuxtLink>
        <h1 class="font-display min-w-0 flex-1 truncate pt-1 text-2xl sm:text-4xl">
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
    </div>
  </header>
</template>
