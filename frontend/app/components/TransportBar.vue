<script setup lang="ts">
import { Headphones as HeadphonesIcon, HeadphoneOff as HeadphoneOffIcon, Play as PlayIcon, Square as StopIcon, Users as UsersIcon } from '@lucide/vue'

// In the toolbar. Playing: for me alone, or proposed for everyone; either the pattern I am working on (PAT) or the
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
  <div v-if="global" class="flex items-center gap-1.5">
    <span class="silk hidden items-center gap-2 pr-1 text-text xl:flex">
      <span class="size-2 animate-pulse rounded-full bg-led shadow-[0_0_10px_var(--led)]" aria-hidden="true" />
      Für alle: {{ globalWhat }}
    </span>
    <button class="flex h-10 items-center gap-2 rounded-sm bg-text pl-3 pr-4 text-on-text hover:bg-text/85 pointer-coarse:h-11" @click="stopGlobal">
      <StopIcon class="size-4 fill-current" aria-hidden="true" />
      <span class="text-sm font-semibold">Stopp<span class="sr-only lg:not-sr-only"> für alle</span></span>
    </button>
    <button
      class="flex h-10 items-center gap-2 rounded-sm border border-line px-3 text-sm hover:bg-raised aria-pressed:bg-raised pointer-coarse:h-11"
      :aria-pressed="blocked ? undefined : listening"
      @click="listen"
    >
      <HeadphoneOffIcon v-if="!listening || blocked" class="size-4" aria-hidden="true" />
      <HeadphonesIcon v-else class="size-4" aria-hidden="true" />
      {{ blocked && listening ? 'Ton einschalten' : 'Mithören' }}
    </button>
  </div>
  <div v-else class="flex items-center gap-1.5">
    <button
      class="flex h-10 min-w-10 items-center justify-center gap-2 rounded-sm bg-text text-on-text hover:bg-text/85 pointer-coarse:h-11 lg:pl-3 lg:pr-4"
      :aria-pressed="playing"
      :title="playing ? 'Stopp' : 'Für mich abspielen'"
      @click="toggle"
    >
      <StopIcon v-if="playing" class="size-4 fill-current" aria-hidden="true" />
      <PlayIcon v-else class="size-4 fill-current" aria-hidden="true" />
      <span class="sr-only text-sm font-semibold lg:not-sr-only">{{ playing ? 'Stopp' : 'Für mich' }}</span>
      <span class="sr-only">, nur du hörst</span>
    </button>
    <button
      class="flex h-10 min-w-10 items-center justify-center gap-2 rounded-sm border border-line text-sm hover:bg-raised disabled:opacity-50 lg:px-3 pointer-coarse:h-11"
      :disabled="!!proposal"
      title="Für alle abspielen"
      @click="propose"
    >
      <UsersIcon class="size-4" aria-hidden="true" />
      <span class="sr-only lg:not-sr-only">Für alle</span>
      <span class="sr-only">abspielen, alle im Raum hören mit</span>
    </button>
    <div role="group" aria-label="Was spielt" class="flex rounded-sm border border-line p-0.5">
      <button
        v-for="choice in (['pattern', 'song'] as const)"
        :key="choice"
        class="silk h-[34px] rounded-[1px] px-2.5 aria-pressed:bg-text aria-pressed:text-on-text hover:bg-raised pointer-coarse:h-10"
        :aria-pressed="mode === choice"
        :title="choice === 'pattern' ? 'Das Pattern, an dem du arbeitest, in Schleife' : 'Die Playlist ab der Startmarke (Klick auf die Taktzahlen)'"
        @click="setMode(choice)"
      >
        {{ choice === 'pattern' ? 'Pat' : 'Song' }}
      </button>
    </div>
  </div>
</template>
