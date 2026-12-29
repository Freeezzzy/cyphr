<script setup lang="ts">
import { Check as CheckIcon, Copy as CopyIcon, RefreshCw as RenewIcon } from '@lucide/vue'

// Inviting someone to a room: the link to copy, or by email for someone who has logged in before.
// Opened from the overview and from the menu of the room (see useInvite).
const { getInvite, addMember } = useRooms()
const { target } = useInvite()

const dialog = ref<HTMLDialogElement>()
const token = ref('')
const full = ref(false)
const copied = ref(false)
const email = ref('')
const message = ref('')
const link = computed(() => (token.value ? `${window.location.origin}/invite/${token.value}` : ''))
const BUTTON = 'flex h-11 shrink-0 items-center justify-center gap-2 rounded-sm px-4 disabled:opacity-50'

watch(target, async (room) => {
  if (!room) return dialog.value?.close()
  token.value = email.value = message.value = ''
  full.value = copied.value = false
  dialog.value?.showModal()
  try {
    const invite = await getInvite(room.id)
    token.value = invite.token
    full.value = !!invite.full
  }
  catch {
    message.value = 'Der Link konnte nicht geladen werden. Versuch es gleich noch einmal.'
  }
})
onBeforeUnmount(() => (target.value = null))

async function copy() {
  try {
    await navigator.clipboard.writeText(link.value)
    copied.value = true
  }
  catch {
    message.value = 'Kopieren hat nicht geklappt. Markiere den Link und kopiere ihn selbst.'
  }
}

async function renew() {
  if (!target.value || !window.confirm('Neuen Link erstellen? Der alte funktioniert dann nicht mehr. Wer schon im Raum ist, bleibt drin.')) return
  try {
    token.value = (await getInvite(target.value.id, true)).token
    copied.value = false
    message.value = 'Neuer Link erstellt. Der alte ist ungültig.'
  }
  catch {
    message.value = 'Das hat nicht geklappt. Der bisherige Link gilt weiter.'
  }
}

const EMAIL_ERRORS: Record<number, string> = {
  403: 'Der Raum ist voll, es passen höchstens 4 Personen hinein.',
  404: 'Mit dieser Mail hat sich noch niemand angemeldet. Schick der Person den Link.',
  409: 'Diese Person ist schon Mitglied.',
}

async function addByEmail() {
  if (!target.value) return
  try {
    await addMember(target.value.id, email.value)
    message.value = `${email.value.trim()} ist jetzt Mitglied.`
    email.value = ''
  }
  catch (error) {
    message.value = EMAIL_ERRORS[(error as { statusCode?: number }).statusCode ?? 0] ?? 'Das hat nicht geklappt. Versuch es gleich noch einmal.'
  }
}
</script>

<template>
  <dialog
    ref="dialog"
    aria-labelledby="invite-title"
    class="m-auto max-h-[calc(100dvh-1rem)] w-[min(100vw-2rem,36rem)] whitespace-normal rounded-sm border bg-device p-0 text-text shadow-edge backdrop:bg-black/70"
    @close="target = null"
  >
    <div class="flex flex-col gap-5 p-4 sm:p-6">
      <div class="flex items-start justify-between gap-4">
        <h2 id="invite-title" class="font-display min-w-0 pt-1 text-4xl wrap-anywhere">
          Zu „{{ target?.name }}“ einladen
        </h2>
        <button class="h-11 shrink-0 rounded-sm px-4 hover:bg-raised" @click="dialog?.close()">
          Schließen
        </button>
      </div>
      <p v-if="full" class="rounded-sm border border-line p-3 text-sm">
        Der Raum ist voll: Es passen höchstens 4 Personen hinein. Über den Link kann gerade niemand mehr beitreten.
      </p>
      <div class="flex flex-col gap-2">
        <label for="invite-link" class="text-sm text-text-muted">Wer diesen Link hat und sich anmeldet, kann beitreten.</label>
        <div class="flex flex-wrap gap-2">
          <input id="invite-link" readonly :value="link" placeholder="Lade Link …" class="h-11 min-w-0 flex-[1_1_14rem] rounded-sm border border-line bg-surface px-3 font-mono text-xs" @focus="($event.target as HTMLInputElement).select()">
          <button :class="[BUTTON, 'bg-text font-medium text-on-text hover:bg-text/85']" :disabled="!link" @click="copy">
            <CheckIcon v-if="copied" class="size-4" aria-hidden="true" /><CopyIcon v-else class="size-4" aria-hidden="true" />
            <span aria-live="polite">{{ copied ? 'Kopiert' : 'Kopieren' }}</span>
          </button>
        </div>
        <button class="flex h-9 w-fit items-center gap-2 text-sm text-text-muted hover:text-text disabled:opacity-50 pointer-coarse:h-11" :disabled="!link" @click="renew">
          <RenewIcon class="size-4" aria-hidden="true" />Neuer Link
        </button>
      </div>
      <form class="flex flex-col gap-2 border-t pt-4" @submit.prevent="addByEmail">
        <label for="invite-email" class="text-sm text-text-muted">Oder per E-Mail, wenn die Person schon einmal hier angemeldet war</label>
        <div class="flex flex-wrap gap-2">
          <input id="invite-email" v-model="email" type="email" required autocomplete="off" class="h-11 min-w-0 flex-[1_1_14rem] rounded-sm border border-line bg-surface px-3">
          <button :class="[BUTTON, 'border border-line hover:bg-raised']">
            Hinzufügen
          </button>
        </div>
      </form>
      <p class="min-h-5 text-sm" role="status">
        {{ message }}
      </p>
    </div>
  </dialog>
</template>
