<script setup lang="ts">
// One room, as one screen like FL Studio: the toolbar on top, below it the sound browser on the left,
// the workspace with the floating windows, and the chat with the comments on the right.
// It is asked over REST first whether the room exists for me; everything else comes over the live connection.
const roomId = useRoute().params.id as string
const exists = !!(await useRooms().getRoom(roomId))
const { loaded, open, close } = useRoom()
const { stop } = useTransport()
const together = useTogether()
const playlist = usePlaylist()
const messages = useMessages()
const undo = useUndo()
const { browserOpen, chatOpen } = useWindows()

// Playing for everyone, the song and the chat listen to the live connection as well.
if (exists) {
  open(roomId, (message) => {
    together.receive(message)
    if (message.type === 'restored') undo.clear()
    if (message.type === 'snapshot' || message.type === 'message' || message.type === 'message-removed') messages.receive(message)
    if (message.type === 'snapshot' || message.type === 'clip' || message.type === 'clip-removed' || message.type === 'pattern-removed') playlist.receive(message)
  })
}
onBeforeUnmount(() => {
  stop()
  close()
  together.leave()
  messages.reset()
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
      <template v-if="loaded">
        <SidePane v-model:open="browserOpen" side="left" name="browser" label="Sound-Browser" :start="240">
          <SoundBrowser class="flex min-h-0 flex-1" />
        </SidePane>
        <RoomWorkspace />
        <SidePane v-model:open="chatOpen" side="right" name="chat" label="Chat und Kommentare" :start="320">
          <ChatPanel class="min-h-0 flex-1" />
        </SidePane>
      </template>
      <p v-else class="p-4 text-sm text-text-muted" role="status">
        Lade den Raum …
      </p>
    </div>
  </div>
</template>
