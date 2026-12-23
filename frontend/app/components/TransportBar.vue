<script setup lang="ts">
import { Headphones as HeadphonesIcon, HeadphoneOff as HeadphoneOffIcon, Play as PlayIcon, Square as StopIcon, Users as UsersIcon } from '@lucide/vue'

// Playing: for me alone, or proposed for everyone. While everyone plays, this bar shows that
// instead, with the stop for everyone and my own switch to listen along or not.
const { playing, blocked, toggle, follow } = useTransport()
const { proposal, global, listening, propose, stopGlobal, setListening } = useTogether()

// The browser kept the sound off (no click on the page yet): this click switches it on.
function listen() {
  if (blocked.value && global.value) follow(global.value)
  else setListening(!listening.value)
}
</script>

<template>
  <div class="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-1 gap-y-2 whitespace-nowrap px-2 pt-4 sm:gap-2 sm:px-6 sm:pt-6">
    <div v-if="global" class="flex items-center gap-1.5 sm:gap-2">
      <span class="hidden items-center gap-2 pr-2 font-mono text-xs uppercase tracking-widest text-text-muted md:flex">
        <span class="size-2 animate-pulse rounded-full bg-text shadow-[0_0_8px_rgb(255_255_255/0.6)]" aria-hidden="true" />
        Läuft für alle
      </span>
      <button class="flex h-12 items-center gap-2 rounded-sm bg-text px-2.5 text-surface hover:bg-white sm:pl-4 sm:pr-5" @click="stopGlobal">
        <StopIcon class="size-5 fill-current" aria-hidden="true" />
        <span class="text-sm font-medium">Stopp<span class="sr-only sm:not-sr-only"> für alle</span></span>
      </button>
      <button
        class="flex h-12 items-center gap-2 rounded-sm border border-line px-2.5 text-sm sm:px-3 hover:bg-raised aria-pressed:bg-raised"
        :aria-pressed="blocked ? undefined : listening"
        @click="listen"
      >
        <HeadphoneOffIcon v-if="!listening || blocked" class="size-4" aria-hidden="true" />
        <HeadphonesIcon v-else class="size-4" aria-hidden="true" />
        {{ blocked && listening ? 'Ton einschalten' : 'Mithören' }}
      </button>
    </div>
    <div v-else class="flex items-center gap-1.5 sm:gap-2">
      <button
        class="flex h-12 items-center gap-2 rounded-sm bg-text px-2.5 text-surface hover:bg-white sm:pl-4 sm:pr-5"
        :aria-pressed="playing"
        @click="toggle"
      >
        <StopIcon v-if="playing" class="size-5 fill-current" aria-hidden="true" />
        <PlayIcon v-else class="size-5 fill-current" aria-hidden="true" />
        <span class="text-sm font-medium">{{ playing ? 'Stopp' : 'Für mich' }}</span>
        <span class="sr-only">, nur du hörst</span>
      </button>
      <button
        class="flex h-12 items-center gap-2 rounded-sm border border-line px-2.5 text-sm sm:px-3 hover:bg-raised disabled:opacity-50"
        :disabled="!!proposal"
        @click="propose"
      >
        <UsersIcon class="hidden size-4 sm:block" aria-hidden="true" />
        Für alle
        <span class="sr-only">abspielen, alle im Raum hören mit</span>
      </button>
    </div>
    <BpmControl />
  </div>
</template>
