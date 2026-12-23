<script setup lang="ts">
import { useIntervalFn } from '@vueuse/core'

// The running proposal to play for everyone, with its countdown. The others can object;
// the one who proposed can take it back. Afterwards a short line says what happened.
const { proposal, notice, nameOf, object, cancel } = useTogether()
const { room } = useRoom()
const { user } = useAuth()
const clock = useClock()

const now = ref(clock.serverNow())
useIntervalFn(() => (now.value = clock.serverNow()), 200)

const seconds = computed(() => (proposal.value ? Math.max(0, Math.ceil((proposal.value.endsAt - now.value) / 1000)) : 0))
const mine = computed(() => proposal.value?.userId === user.value?.id)
const objected = computed(() => !!user.value && !!proposal.value?.objections.includes(user.value.id))
const proposer = computed(() => room.value?.members.find(member => member.id === proposal.value?.userId))
const { patterns } = usePatterns()
// What would be played: the song, or a pattern by its name.
const what = computed(() => {
  const play = proposal.value?.play
  if (play?.mode !== 'pattern') return 'den Song'
  return `„${patterns.value.find(p => p.id === play.patternId)?.name ?? 'Pattern'}“`
})
</script>

<template>
  <div class="mx-auto max-w-[1200px] sm:px-6" role="status">
    <div v-if="proposal" class="mt-4 flex min-h-14 flex-wrap items-center gap-x-3 gap-y-1 border-y bg-raised px-3 py-2 sm:rounded-sm sm:border sm:px-4">
      <PersonBadge v-if="proposer" :name="proposer.name" :color-index="proposer.colorIndex" :you="mine" />
      <p class="min-w-0 flex-1 text-sm">
        {{ mine ? 'Du willst' : `${nameOf(proposal.userId)} will` }} {{ what }} für alle abspielen
        <span class="text-text-muted">
          · startet <span aria-hidden="true">in <span class="font-mono tabular-nums">{{ seconds }}</span> s</span>
          <span class="sr-only">in wenigen Sekunden, wenn die Mehrheit nicht widerspricht</span>
          <template v-if="proposal.objections.length">· {{ proposal.objections.length }} Einspruch</template>
        </span>
      </p>
      <button v-if="mine" class="h-11 rounded-sm border border-line px-4 text-sm hover:bg-surface" @click="cancel">
        Zurückziehen
      </button>
      <button
        v-else
        class="h-11 rounded-sm border border-line px-4 text-sm hover:bg-surface disabled:opacity-50"
        :disabled="objected"
        @click="object(proposal.id)"
      >
        {{ objected ? 'Einspruch erhoben' : 'Einspruch' }}
      </button>
    </div>
    <p v-else-if="notice" class="flex min-h-11 items-center px-3 pt-4 text-sm text-text-muted sm:px-0">
      {{ notice }}
    </p>
  </div>
</template>
