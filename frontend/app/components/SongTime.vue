<script setup lang="ts">
// The time display in the toolbar, as in FL Studio: where the music is, as bar:beat:step. While it
// plays, useTransport writes the digits straight into the element (data-song-time), like the
// playheads; standing still it shows where playing would start (the song's start marker, or 1:1:1).
const { playing, mode } = useTransport()
const { songStart } = usePlaylist()
const resting = computed(() => positionText(mode.value === 'song' ? songStart.value * STEPS_PER_BAR : 0))
</script>

<template>
  <div class="flex h-10 min-w-24 flex-col justify-center rounded-sm bg-lcd px-2.5 shadow-[inset_0_2px_4px_rgb(0_0_0/0.6)]" title="Position: Takt : Schlag : Step">
    <span class="silk text-[8px] leading-3 text-led/70" aria-hidden="true">Takt:Schlag:Step</span>
    <span v-if="playing" data-song-time class="font-mono text-lg font-medium leading-5 tabular-nums text-led" aria-hidden="true" />
    <span v-else class="font-mono text-lg font-medium leading-5 tabular-nums text-led"><span class="sr-only">Position </span>{{ resting }}</span>
  </div>
</template>
