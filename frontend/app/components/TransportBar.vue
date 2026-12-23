<script setup lang="ts">
import { Headphones as HeadphonesIcon, HeadphoneOff as HeadphoneOffIcon, Play as PlayIcon, Square as StopIcon, Users as UsersIcon } from '@lucide/vue'

// Playing: for me alone, or proposed for everyone; either the pattern I am working on (PAT) or the
// song (SONG). While everyone plays, this bar shows that instead, with the stop for everyone and
// my own switch to listen along or not.
const { playing, blocked, mode, toggle, follow, setMode } = useTransport()
const { patterns } = usePatterns()
const { proposal, global, listening, propose, stopGlobal, setListening } = useTogether()
// What everyone hears: the song, or a pattern by its name.
const globalWhat = computed(() => {
  const play = global.value
  if (play?.mode !== 'pattern') return 'Song'
  return patterns.value.find(p => p.id === play.patternId)?.name ?? 'Pattern'
})

// The browser kept the sound off (no click on the page yet): this click switches it on.
function listen() {
  if (blocked.value && global.value) follow(global.value)
  else setListening(!listening.value)
}
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-1 gap-y-2 whitespace-nowrap border-b px-3 py-3 sm:gap-2 sm:px-5">
    <div v-if="global" class="flex items-center gap-1.5 sm:gap-2">
      <span class="silk hidden items-center gap-2 pr-2 text-text md:flex">
        <span class="size-2.5 animate-pulse rounded-full bg-led shadow-[0_0_10px_var(--led)]" aria-hidden="true" />
        Läuft für alle: {{ globalWhat }}
      </span>
      <button class="flex h-12 items-center gap-2 rounded-sm bg-text px-2.5 text-on-text hover:bg-text/85 sm:pl-4 sm:pr-5" @click="stopGlobal">
        <StopIcon class="size-5 fill-current" aria-hidden="true" />
        <span class="text-sm font-semibold">Stopp<span class="sr-only sm:not-sr-only"> für alle</span></span>
      </button>
      <button
        class="flex h-12 items-center gap-2 rounded-sm border-2 border-text px-2.5 text-sm sm:px-3 hover:bg-raised aria-pressed:bg-raised"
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
        class="flex h-12 items-center gap-2 rounded-sm bg-text px-2.5 text-on-text hover:bg-text/85 sm:pl-4 sm:pr-5"
        :aria-pressed="playing"
        @click="toggle"
      >
        <StopIcon v-if="playing" class="size-5 fill-current" aria-hidden="true" />
        <PlayIcon v-else class="size-5 fill-current" aria-hidden="true" />
        <span class="text-sm font-semibold">{{ playing ? 'Stopp' : 'Für mich' }}</span>
        <span class="sr-only">, nur du hörst</span>
      </button>
      <button
        class="flex h-12 items-center gap-2 rounded-sm border-2 border-text px-2.5 text-sm sm:px-3 hover:bg-raised disabled:opacity-50"
        :disabled="!!proposal"
        @click="propose"
      >
        <UsersIcon class="hidden size-4 sm:block" aria-hidden="true" />
        Für alle
        <span class="sr-only">abspielen, alle im Raum hören mit</span>
      </button>
      <div role="group" aria-label="Was spielt" class="ml-1 flex rounded-sm border-2 border-text p-0.5">
        <button
          v-for="choice in (['pattern', 'song'] as const)"
          :key="choice"
          class="silk h-10 rounded-[1px] px-3 aria-pressed:bg-text aria-pressed:text-on-text hover:bg-raised"
          :aria-pressed="mode === choice"
          :title="choice === 'pattern' ? 'Das Pattern, an dem du arbeitest, in Schleife' : 'Die Playlist von vorn'"
          @click="setMode(choice)"
        >
          {{ choice === 'pattern' ? 'Pat' : 'Song' }}
        </button>
      </div>
    </div>
    <BpmControl />
  </div>
</template>
