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
  <div role="status">
    <div v-if="proposal" class="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1 border-b bg-raised px-3 py-1.5">
      <PersonBadge v-if="proposer" :name="proposer.name" :color-index="proposer.colorIndex" :you="mine" />
      <p class="min-w-0 flex-1 text-sm">
        {{ mine ? 'Du willst' : `${nameOf(proposal.userId)} will` }} {{ what }} für alle abspielen
        <span class="text-text-muted">
          · startet <span aria-hidden="true">in <span class="font-mono tabular-nums">{{ seconds }}</span> s</span>
          <span class="sr-only">in wenigen Sekunden, wenn die Mehrheit nicht widerspricht</span>
          <template v-if="proposal.objections.length">· {{ proposal.objections.length }} Einspruch</template>
        </span>
      </p>
      <button v-if="mine" class="h-10 rounded-sm border border-line px-4 text-sm hover:bg-surface pointer-coarse:h-11" @click="cancel">
        Zurückziehen
      </button>
      <button
        v-else
        class="h-10 rounded-sm border border-line px-4 text-sm hover:bg-surface disabled:opacity-50 pointer-coarse:h-11"
        :disabled="objected"
        @click="object(proposal.id)"
      >
        {{ objected ? 'Einspruch erhoben' : 'Einspruch' }}
      </button>
    </div>
    <p v-else-if="notice" class="flex min-h-10 items-center border-b px-3 text-sm text-text-muted">
      {{ notice }}
    </p>
  </div>
</template>
