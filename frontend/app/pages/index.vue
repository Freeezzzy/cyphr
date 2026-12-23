<script setup lang="ts">
import { Plus as PlusIcon } from '@lucide/vue'
import type { Room } from '~/types/room'

type RoomRef = Pick<Room, 'id' | 'name'>

// Overview of the rooms of whoever is logged in: open, create, rename, share and delete them.
const { user, load: loadUser } = useAuth()
const { rooms, load, addRoom, renameRoom, removeRoom, addMember } = useRooms()
await loadUser()
if (user.value) await load()

// Who is in which room changes all the time, but nothing here has to be instant.
// Asking again every few seconds (polling) is enough; no live connection needed.
const POLL_INTERVAL = 10_000
if (user.value) {
  const timer = setInterval(load, POLL_INTERVAL)
  onBeforeUnmount(() => clearInterval(timer))
}

const dialog = ref<{ show: () => void; close: () => void }>()

async function onCreate(name: string, templateId: string) {
  const id = await addRoom(name, templateId)
  dialog.value?.close()
  await navigateTo(`/rooms/${id}`)
}

function onRename(room: RoomRef) {
  const name = window.prompt('Neuer Name', room.name)
  if (name?.trim() && name !== room.name) renameRoom(room.id, name.trim())
}

const ADD_MEMBER_ERRORS: Record<number, string> = {
  404: 'Mit dieser Mail hat sich noch niemand angemeldet.',
  409: 'Diese Person ist schon Mitglied.',
}

async function onShare(room: RoomRef) {
  const email = window.prompt(`Wen möchtest du zu „${room.name}“ einladen? (E-Mail)`)
  if (!email) return
  try {
    await addMember(room.id, email)
  }
  catch (error) {
    const message = ADD_MEMBER_ERRORS[(error as { statusCode?: number }).statusCode ?? 0]
    if (!message) throw error
    window.alert(message)
  }
}

// Deleting a room also deletes every track and note in it, so ask first.
function onRemove(room: RoomRef) {
  if (window.confirm(`„${room.name}“ mit allen Spuren löschen?`)) removeRoom(room.id)
}
</script>

<template>
  <div class="min-h-dvh">
    <header class="flex h-14 items-center justify-between gap-4 border-b bg-titlebar px-3">
      <CyphrMark small />
      <AuthStatus />
    </header>

    <main class="mx-auto flex max-w-5xl flex-col gap-6 px-3 py-6 sm:px-6 sm:py-10">
      <section v-if="!user" class="flex max-w-[40rem] flex-col gap-4 py-8 sm:py-16">
        <h1 class="font-display text-5xl sm:text-7xl">
          Baut zusammen einen Beat, live im Browser.
        </h1>
        <p class="max-w-[65ch] text-lg text-text-muted">
          Jede Person hat ihre Farbe und ihre Spuren. Wer eine Spur hat, entscheidet; alle anderen schlagen vor. Melde dich an, um einen Raum anzulegen oder deine Räume zu öffnen.
        </p>
      </section>

      <section v-else class="flex flex-col gap-4">
        <div class="flex flex-wrap items-end justify-between gap-4">
          <h1 class="font-display text-5xl">
            Deine Räume
          </h1>
          <button class="flex h-10 items-center gap-2 rounded-sm bg-text px-4 text-sm font-semibold text-on-text hover:bg-text/85 pointer-coarse:h-11" @click="dialog?.show()">
            <PlusIcon class="size-4" aria-hidden="true" />
            Raum anlegen
          </button>
        </div>

        <p v-if="!rooms.length" class="rounded-sm border border-dashed border-line p-6 text-text-muted">
          Noch keine Räume. Leg den ersten an und such dir einen Stil aus.
        </p>
        <div v-else class="overflow-hidden rounded-sm border bg-panel">
          <div class="silk hidden h-8 grid-cols-[minmax(0,1fr)_4.5rem_7rem_minmax(0,14rem)_7.5rem] items-center gap-4 border-b bg-titlebar px-3 text-text-muted sm:grid" aria-hidden="true">
            <span>Raum</span><span>Tempo</span><span>Mitglieder</span><span>Gerade da</span><span />
          </div>
          <ul aria-label="Deine Räume">
            <RoomRow
              v-for="room in rooms"
              :key="room.id"
              :room="room"
              @share="onShare(room)"
              @rename="onRename(room)"
              @remove="onRemove(room)"
            />
          </ul>
        </div>
      </section>
      <NewRoomDialog ref="dialog" @create="onCreate" />
    </main>
  </div>
</template>
