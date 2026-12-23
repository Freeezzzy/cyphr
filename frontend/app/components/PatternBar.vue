<script setup lang="ts">
import { Copy as CopyIcon, Lock as LockIcon, LockOpen as UnlockIcon, Pencil as PencilIcon, Plus as PlusIcon, Trash2 as TrashIcon } from '@lucide/vue'

// The patterns of the room as a row of tabs, and what can be done with the one I am working on.
// Each tab shows its creator's color and the initials of whoever else is in it right now.
const { patterns, current, select, add, rename, setBars, remove, setLocked } = usePatterns()
const { room, tracks } = useRoom()
const { peers } = usePresence()
const { user } = useAuth()
const { contentBars, barsOf } = usePlaylist()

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
  <div class="flex flex-col gap-2 border-b px-3 py-3 sm:px-5">
    <div role="tablist" aria-label="Patterns" class="flex gap-1 overflow-x-auto">
      <button
        v-for="p in patterns"
        :key="p.id"
        role="tab"
        :aria-selected="p.id === current"
        class="flex h-11 shrink-0 items-center gap-2 rounded-sm border px-3 text-sm hover:bg-raised aria-selected:border-text aria-selected:bg-raised"
        @click="select(p.id)"
      >
        <span class="size-2.5 rounded-[2px]" :style="{ backgroundColor: colorOf(p.creatorId) }" aria-hidden="true" />
        <span class="max-w-40 truncate">{{ p.name }}</span>
        <span class="font-mono text-xs text-text-muted">{{ barsOf(p.id) }}T</span>
        <span v-if="visitors[p.id]" class="flex -space-x-1.5">
          <PersonBadge v-for="[id, visitor] in visitors[p.id]" :key="id" :name="visitor.name" :color-index="visitor.colorIndex" class="size-5! text-[9px]" />
        </span>
      </button>
      <button class="flex size-11 shrink-0 items-center justify-center rounded-sm border border-dashed border-line hover:bg-raised" aria-label="Neues Pattern" title="Neues Pattern" @click="add(nextName())">
        <PlusIcon class="size-4" aria-hidden="true" />
      </button>
    </div>
    <div v-if="pattern" class="flex flex-wrap items-center gap-1 text-sm">
      <label class="flex h-11 items-center gap-2 pr-2">
        <span class="text-text-muted">Länge</span>
        <select class="h-9 rounded-sm border border-line bg-surface px-2" :value="pattern.bars && pattern.bars > contentBars(pattern.id) ? pattern.bars : 'auto'" @change="onBars">
          <option value="auto">Automatisch ({{ contentBars(pattern.id) }} {{ contentBars(pattern.id) === 1 ? 'Takt' : 'Takte' }})</option>
          <option v-for="bars in MAX_BARS" :key="bars" :value="bars" :disabled="bars < contentBars(pattern.id)">{{ bars }} {{ bars === 1 ? 'Takt' : 'Takte' }}</option>
        </select>
      </label>
      <button class="flex h-11 items-center gap-1.5 rounded-sm px-3 hover:bg-raised" @click="add(nextName(pattern.name), pattern.id)">
        <CopyIcon class="size-4" aria-hidden="true" />Duplizieren
      </button>
      <button class="flex h-11 items-center gap-1.5 rounded-sm px-3 hover:bg-raised" @click="onRename">
        <PencilIcon class="size-4" aria-hidden="true" />Umbenennen
      </button>
      <button v-if="patterns.length > 1" class="flex h-11 items-center gap-1.5 rounded-sm px-3 hover:bg-raised hover:text-destructive" @click="onRemove">
        <TrashIcon class="size-4" aria-hidden="true" />Löschen
      </button>
      <button v-if="myTracks.length" class="flex h-11 items-center gap-1.5 rounded-sm px-3 hover:bg-raised" @click="setLocked(released)">
        <LockIcon v-if="released" class="size-4" aria-hidden="true" />
        <UnlockIcon v-else class="size-4" aria-hidden="true" />
        {{ released ? 'Meine Spuren hier sperren' : 'Meine Spuren hier freigeben' }}
      </button>
    </div>
  </div>
</template>
