<script setup lang="ts">
// Who has the board open right now, top right, like in FigJam: the others first, every window
// in the color of its pointer. Clicking someone follows them; clicking again stops.
// Me at the end, set apart and without a color: I cannot follow myself.
const { user } = useAuth()
const { peers, followingId, follow } = usePresence()

const followed = computed(() => (followingId.value ? peers.value[followingId.value] : undefined))
</script>

<template>
  <div class="fixed right-6 top-6 flex items-center gap-3 rounded-xl border bg-white px-3 py-2 shadow-lg">
    <button
      v-for="peer in peers"
      :key="peer.connectionId"
      class="rounded-full transition-transform hover:scale-110"
      :class="{ 'scale-110': peer.connectionId === followingId }"
      :title="peer.connectionId === followingId ? `${peer.name} nicht mehr folgen` : `${peer.name} folgen`"
      @click="follow(peer.connectionId === followingId ? null : peer.connectionId)"
    >
      <UserAvatar :name="peer.name" :avatar-url="peer.avatarUrl" :color="presenceColor(peer.connectionId)" />
    </button>
    <div v-if="Object.keys(peers).length" class="h-6 w-px bg-border" />
    <div v-if="user" class="flex items-center gap-2" :title="`${user.name} (du)`">
      <UserAvatar :name="user.name" :avatar-url="user.avatarUrl" />
      <span class="text-xs font-medium text-muted-foreground">Du</span>
    </div>
  </div>
  <!-- While following, a frame in their color shows whose view this is. -->
  <div
    v-if="followed"
    class="pointer-events-none fixed inset-0 border-4"
    :style="{ borderColor: presenceColor(followed.connectionId) }"
  >
    <span
      class="absolute left-1/2 top-0 -translate-x-1/2 rounded-b-md px-2 py-0.5 text-xs text-white"
      :style="{ backgroundColor: presenceColor(followed.connectionId) }"
    >Du folgst {{ followed.name }}</span>
  </div>
</template>
