<script setup lang="ts">
// One room, as one screen like a DAW: the toolbar on top, the windows below over the full height.
// It is asked over REST first whether the room exists for me; everything else comes over the live connection.
const roomId = useRoute().params.id as string
const exists = !!(await useRooms().getRoom(roomId))
const { loaded, open, close } = useRoom()
const { stop } = useTransport()
const together = useTogether()
const playlist = usePlaylist()
// Below lg the sound browser is opened over the windows (button in the window's title bar).
const browserOpen = useState('browserOpen', () => false)

// Playing for everyone and the song listen to the live connection as well.
if (exists) {
  open(roomId, (message) => {
    together.receive(message)
    if (message.type === 'snapshot' || message.type === 'clip' || message.type === 'clip-removed' || message.type === 'pattern-removed') playlist.receive(message)
  })
}
onBeforeUnmount(() => {
  stop()
  close()
  together.leave()
})
</script>

<template>
  <main v-if="!exists" class="flex min-h-screen flex-col items-center justify-center gap-4 p-4 text-center">
    <p>Diesen Raum gibt es nicht, oder du bist kein Mitglied.</p>
    <NuxtLink to="/" class="flex h-11 items-center rounded-sm border border-line px-4 hover:bg-raised">
      Zu deinen Räumen
    </NuxtLink>
  </main>
  <div v-else class="flex h-dvh flex-col overflow-hidden">
    <RotateHint />
    <RoomToolbar />
    <ProposalBanner />
    <div class="relative flex min-h-0 flex-1">
      <SoundBrowser
        v-if="loaded"
        :class="browserOpen ? 'absolute bottom-0 left-0 top-10 z-20 flex shadow-edge' : 'hidden'"
        class="lg:static lg:flex lg:shadow-none"
        @keydown.escape="browserOpen = false"
      />
      <RoomWindow v-if="loaded" />
      <p v-else class="p-4 text-sm text-text-muted" role="status">
        Lade den Raum …
      </p>
    </div>
  </div>
</template>
