<script setup lang="ts">
// One room: the header with playing and tempo, and the beat grid.
// It is asked over REST first whether the room exists for me; everything else comes over the live connection.
const roomId = useRoute().params.id as string
const exists = !!(await useRooms().getRoom(roomId))
const { loaded, open, close } = useRoom()
const { stop } = useTransport()
const together = useTogether()
const playlist = usePlaylist()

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
  <div v-else class="min-h-screen">
    <RoomHeader />
    <ProposalBanner />
    <TrackGrid v-if="loaded" />
    <p v-else class="p-4 text-sm text-text-muted" role="status">
      Lade den Raum …
    </p>
  </div>
</template>
