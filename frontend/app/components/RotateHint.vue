<script setup lang="ts">
import { Smartphone as PhoneIcon } from '@lucide/vue'

// On a phone held upright the room does not fit: the windows need the width. Then this covers it
// and asks to turn the phone. Only CSS decides (portrait and narrower than md), nothing is measured.
</script>

<template>
  <div class="fixed inset-0 z-50 hidden flex-col items-center justify-center gap-4 bg-surface p-6 text-center portrait:max-md:flex" role="status">
    <PhoneIcon class="size-10 rotate-90 text-text-muted" aria-hidden="true" />
    <p class="font-display text-3xl">
      Dreh dein Handy
    </p>
    <p class="max-w-[30ch] text-sm text-text-muted">
      Im Querformat haben Channel Rack, Piano Roll und Playlist genug Platz.
    </p>
  </div>
</template>
