<script setup lang="ts">
import { onClickOutside } from '@vueuse/core'
import { ChevronDown as ChevronIcon, Copy as CopyIcon, Lock as LockIcon, LockOpen as UnlockIcon, Pencil as PencilIcon, Plus as PlusIcon, Trash2 as TrashIcon } from '@lucide/vue'

// The pattern I work on, in the toolbar as in a DAW: a button that opens the list of the room's patterns
// and what can be done with the current one. Each pattern shows its creator's color and the
// initials of whoever else is in it right now.
const { patterns, current, select, add, rename, setBars, remove, setLocked } = usePatterns()
const { room, tracks } = useRoom()
const { peers } = usePresence()
const { user } = useAuth()
const { contentBars, barsOf } = usePlaylist()

const open = ref(false)
const root = ref<HTMLElement>()
onClickOutside(root, () => (open.value = false))

const pattern = computed(() => patterns.value.find(p => p.id === current.value))
const colorOf = (creatorId?: string) => personColor(room.value?.members.find(member => member.id === creatorId)?.colorIndex ?? -1)
// Each person once per pattern, even with several windows open.
const visitors = computed(() => {
  const byPattern: Record<string, Map<string, { name: string; colorIndex: number }>> = {}
  for (const peer of Object.values(peers.value)) {
    if (peer.patternId && peer.userId !== user.value?.id) (byPattern[peer.patternId] ??= new Map()).set(peer.userId, peer)
  }
  return byPattern
})
// The whole-pattern switch only for someone who owns tracks; "released" once all of them are.
const myTracks = computed(() => tracks.value.filter(track => track.ownerId === user.value?.id))
const released = computed(() => myTracks.value.length > 0 && myTracks.value.every(track => !track.locked))

function nextName(base = 'Pattern') {
  // A copy counts from 2 ("Drums 2"); a new pattern from the number of patterns.
  let n = base === 'Pattern' ? patterns.value.length + 1 : 2
  while (patterns.value.some(p => p.name === `${base} ${n}`)) n++
  return `${base} ${n}`
}

function choose(id: string) {
  select(id)
  open.value = false
}

function onRename() {
  const name = pattern.value && window.prompt('Neuer Name für das Pattern', pattern.value.name)
  if (name?.trim()) rename(current.value, name.trim())
}

function onRemove() {
  if (pattern.value && window.confirm(`„${pattern.value.name}“ mit allen Noten löschen? Es verschwindet auch aus dem Song.`)) remove(current.value)
}

function onBars(event: Event) {
  const value = (event.target as HTMLSelectElement).value
  setBars(current.value, value === 'auto' ? null : Number(value))
}
</script>

<template>
  <div ref="root" class="relative" @keydown.escape="open = false">
    <button
      class="flex h-10 w-36 items-center lg:w-52 gap-2 rounded-sm border border-line bg-surface px-2.5 text-sm hover:bg-raised pointer-coarse:h-11"
      :aria-expanded="open"
      aria-haspopup="true"
      @click="open = !open"
    >
      <span class="sr-only">Pattern:</span>
      <span class="size-2.5 shrink-0 rounded-[2px]" :style="{ backgroundColor: colorOf(pattern?.creatorId) }" aria-hidden="true" />
      <span class="min-w-0 flex-1 truncate text-left">{{ pattern?.name }}</span>
      <span class="font-mono text-xs text-text-muted">{{ barsOf(current) }}T</span>
      <ChevronIcon class="size-4 text-text-muted" aria-hidden="true" />
    </button>
    <div v-if="open" class="absolute left-0 top-full z-30 mt-1 w-72 rounded-sm border bg-panel py-1 shadow-edge">
      <ul aria-label="Patterns" class="max-h-72 overflow-y-auto">
        <li v-for="p in patterns" :key="p.id">
          <button
            class="flex h-10 w-full items-center gap-2 px-3 text-sm hover:bg-raised aria-current:bg-raised aria-current:font-semibold"
            :aria-current="p.id === current"
            @click="choose(p.id)"
          >
            <span class="size-2.5 shrink-0 rounded-[2px]" :style="{ backgroundColor: colorOf(p.creatorId) }" aria-hidden="true" />
            <span class="min-w-0 flex-1 truncate text-left">{{ p.name }}</span>
            <span v-if="visitors[p.id]" class="flex -space-x-1.5">
              <PersonBadge v-for="[id, visitor] in visitors[p.id]" :key="id" :name="visitor.name" :color-index="visitor.colorIndex" class="size-5! text-[9px]" />
            </span>
            <span class="font-mono text-xs text-text-muted">{{ barsOf(p.id) }}T</span>
          </button>
        </li>
      </ul>
      <button class="flex h-10 w-full items-center gap-2 border-b px-3 text-sm hover:bg-raised" @click="add(nextName())">
        <PlusIcon class="size-4" aria-hidden="true" />Neues Pattern
      </button>
      <div v-if="pattern" class="flex flex-col pt-1 text-sm">
        <label class="flex h-10 items-center gap-2 px-3">
          <span class="text-text-muted">Länge</span>
          <select class="h-8 flex-1 rounded-sm border border-line bg-surface px-1" :value="pattern.bars && pattern.bars > contentBars(pattern.id) ? pattern.bars : 'auto'" @change="onBars">
            <option value="auto">Automatisch ({{ contentBars(pattern.id) }} {{ contentBars(pattern.id) === 1 ? 'Takt' : 'Takte' }})</option>
            <option v-for="bars in MAX_BARS" :key="bars" :value="bars" :disabled="bars < contentBars(pattern.id)">{{ bars }} {{ bars === 1 ? 'Takt' : 'Takte' }}</option>
          </select>
        </label>
        <button class="flex h-10 items-center gap-2 px-3 hover:bg-raised" @click="add(nextName(pattern.name), pattern.id)">
          <CopyIcon class="size-4" aria-hidden="true" />Duplizieren
        </button>
        <button class="flex h-10 items-center gap-2 px-3 hover:bg-raised" @click="onRename">
          <PencilIcon class="size-4" aria-hidden="true" />Umbenennen
        </button>
        <button v-if="myTracks.length" class="flex h-10 items-center gap-2 px-3 hover:bg-raised" @click="setLocked(released)">
          <LockIcon v-if="released" class="size-4" aria-hidden="true" />
          <UnlockIcon v-else class="size-4" aria-hidden="true" />
          {{ released ? 'Meine Spuren hier sperren' : 'Meine Spuren hier freigeben' }}
        </button>
        <button v-if="patterns.length > 1" class="flex h-10 items-center gap-2 px-3 hover:bg-raised hover:text-destructive" @click="onRemove">
          <TrashIcon class="size-4" aria-hidden="true" />Löschen
        </button>
      </div>
    </div>
  </div>
</template>
