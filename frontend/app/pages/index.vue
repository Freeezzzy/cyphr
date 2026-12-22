<script setup lang="ts">
import { Pencil as PencilIcon, Plus as PlusIcon, Trash2 as TrashIcon, UserPlus as UserPlusIcon } from '@lucide/vue'
import type { Member, Room } from '~/types/room'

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

function isLive(live: readonly Member[] | undefined, memberId: string) {
  return live?.some(member => member.id === memberId)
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
  <main class="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-8 sm:py-12">
    <header class="flex items-center justify-between gap-4">
      <h1 class="font-mono text-xl font-medium uppercase tracking-widest">
        Cyphr
      </h1>
      <AuthStatus />
    </header>

    <section v-if="!user" class="flex flex-col gap-2">
      <p class="text-xl">
        Baut zusammen einen Beat, live im Browser.
      </p>
      <p class="text-text-muted">
        Melde dich an, um einen Raum anzulegen oder deine Räume zu öffnen.
      </p>
    </section>

    <section v-else class="flex flex-col gap-4">
      <div class="flex items-center justify-between gap-4">
        <h2 class="text-base font-medium">
          Deine Räume
        </h2>
        <button class="flex h-11 items-center gap-2 rounded-sm bg-text px-4 font-medium text-surface hover:bg-white" @click="dialog?.show()">
          <PlusIcon class="size-4" aria-hidden="true" />
          Raum anlegen
        </button>
      </div>

      <p v-if="!rooms.length" class="text-text-muted">
        Noch keine Räume. Leg den ersten an und such dir einen Stil aus.
      </p>

      <ul class="flex flex-col gap-2">
        <li v-for="room in rooms" :key="room.id" class="flex items-center gap-2 rounded-sm border bg-panel pr-2">
          <NuxtLink :to="`/rooms/${room.id}`" class="flex min-w-0 flex-1 items-center gap-4 py-3 pl-4">
            <span class="min-w-0 flex-1">
              <span class="block truncate font-medium">{{ room.name }}</span>
              <span class="font-mono text-xs tabular-nums text-text-muted">{{ room.bpm }} BPM</span>
            </span>
            <span class="flex shrink-0 -space-x-1.5">
              <PersonBadge
                v-for="member in room.members"
                :key="member.id"
                :name="member.name"
                :color-index="isLive(room.live, member.id) ? member.colorIndex : undefined"
                class="ring-2 ring-panel"
              />
            </span>
          </NuxtLink>
          <button class="flex size-11 items-center justify-center rounded-sm hover:bg-raised" :aria-label="`Jemanden zu ${room.name} einladen`" @click="onShare(room)">
            <UserPlusIcon class="size-4" />
          </button>
          <button class="flex size-11 items-center justify-center rounded-sm hover:bg-raised" :aria-label="`${room.name} umbenennen`" @click="onRename(room)">
            <PencilIcon class="size-4" />
          </button>
          <button class="flex size-11 items-center justify-center rounded-sm text-destructive hover:bg-raised" :aria-label="`${room.name} löschen`" @click="onRemove(room)">
            <TrashIcon class="size-4" />
          </button>
        </li>
      </ul>
      <p v-if="rooms.length" class="text-xs text-text-muted">
        Farbig: gerade im Raum. Grau: gerade nicht da.
      </p>
    </section>
    <NewRoomDialog ref="dialog" @create="onCreate" />
  </main>
</template>
