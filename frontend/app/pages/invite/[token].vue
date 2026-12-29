<script setup lang="ts">
import { LogIn as LogInIcon } from '@lucide/vue'
import type { Invitation } from '~/types/room'

// Where an invite link leads. First log in (the login comes back here), then see which room it is and
// who is in it. Only the button joins: opening a link must not change anything.
const route = useRoute()
const token = route.params.token as string
const { user, load, login } = useAuth()
const { getInvitation, join } = useRooms()

const invitation = ref<Invitation>()
const problem = ref<'invalid' | 'failed'>()
const busy = ref(false)
const status = (error: unknown) => (error as { statusCode?: number }).statusCode

if (!user.value) await load()
if (user.value) await look()

async function look() {
  try {
    invitation.value = await getInvitation(token)
    if (invitation.value.joined) await navigateTo(`/rooms/${invitation.value.roomId}`, { replace: true })
  }
  catch (error) {
    problem.value = status(error) === 404 ? 'invalid' : 'failed'
  }
}

async function onJoin() {
  busy.value = true
  try {
    const { roomId } = await join(token)
    await navigateTo(`/rooms/${roomId}`, { replace: true })
  }
  // Taken in the meantime (403) or replaced by a new link (404).
  catch (error) {
    if (status(error) === 403 && invitation.value) invitation.value = { ...invitation.value, full: true }
    else problem.value = status(error) === 404 ? 'invalid' : 'failed'
    busy.value = false
  }
}

const PROBLEMS = {
  invalid: ['Dieser Link gilt nicht mehr', 'Vielleicht wurde er durch einen neuen ersetzt, oder den Raum gibt es nicht mehr. Lass dir den aktuellen Link schicken.'],
  failed: ['Das hat nicht geklappt', 'Der Server antwortet gerade nicht richtig. Lade die Seite gleich noch einmal.'],
}
const PRIMARY = 'flex h-12 items-center justify-center gap-2 rounded-sm bg-text px-5 font-medium text-on-text hover:bg-text/85 disabled:opacity-50'
</script>

<template>
  <main class="flex min-h-dvh flex-col items-center justify-center p-4">
    <div class="flex w-full max-w-md flex-col gap-5 rounded-sm border bg-panel p-5 shadow-edge sm:p-8">
      <CyphrMark small />

      <template v-if="problem">
        <h1 class="font-display text-4xl">
          {{ PROBLEMS[problem][0] }}
        </h1>
        <p class="text-text-muted">
          {{ PROBLEMS[problem][1] }}
        </p>
      </template>

      <template v-else-if="!user">
        <h1 class="font-display text-4xl">
          Du bist zu einem Beat eingeladen
        </h1>
        <p class="text-text-muted">
          Melde dich an, dann siehst du, in welchen Raum es geht.
        </p>
        <button :class="PRIMARY" @click="login(route.path)">
          <LogInIcon class="size-4" aria-hidden="true" />Mit Google anmelden
        </button>
        <p class="text-sm text-text-muted">
          Google blockiert die Anmeldung? Dann öffne den Link direkt in Safari oder Chrome statt in einer anderen App.
        </p>
      </template>

      <template v-else-if="invitation">
        <h1 class="font-display text-4xl wrap-anywhere">
          {{ invitation.full ? `„${invitation.name}“ ist voll` : `Einladung zu „${invitation.name}“` }}
        </h1>
        <ul class="flex flex-col gap-2" aria-label="Schon dabei">
          <li v-for="member in invitation.members" :key="member.id" class="flex items-center gap-2">
            <PersonBadge :name="member.name" :color-index="member.colorIndex" aria-hidden="true" />
            <span class="truncate">{{ member.name }}</span>
          </li>
        </ul>
        <p v-if="invitation.full" class="text-text-muted">
          In einen Raum passen höchstens 4 Personen.
        </p>
        <button v-else :class="PRIMARY" :disabled="busy" @click="onJoin">
          {{ busy ? 'Trete bei …' : 'Beitreten' }}
        </button>
      </template>

      <NuxtLink v-if="user && (problem || invitation?.full)" to="/" class="flex h-11 items-center justify-center rounded-sm border border-line px-4 hover:bg-raised">
        Zu deinen Räumen
      </NuxtLink>
    </div>
  </main>
</template>
