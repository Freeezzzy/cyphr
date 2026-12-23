<script setup lang="ts">
import { onClickOutside, useWindowSize } from '@vueuse/core'
import { Copy as CopyIcon, Music as SoundIcon, Pencil as PencilIcon, Trash2 as TrashIcon } from '@lucide/vue'

// The channel menu, opened where the right click was. Entries only the owner may use are
// greyed out for everyone else, with the reason as a tooltip. Escape or a click elsewhere closes it.
const actions = useTrackMenu()
const { menu, close } = actions
const { tracks } = useRoom()
const { isMine, ownerOf } = useOwnership()

const track = computed(() => tracks.value.find(t => t.id === menu.value?.trackId))
const mine = computed(() => !!track.value && isMine(track.value))
const why = computed(() => (mine.value ? undefined : track.value?.ownerId ? `Nur ${ownerOf(track.value)?.name} ändert diese Spur` : 'Übernimm die Spur zuerst'))
const { width, height } = useWindowSize()
const root = ref<HTMLElement>()
onClickOutside(root, close)
// The first entry gets the focus, so the menu works with the keyboard as well.
watch(root, el => el?.querySelector<HTMLElement>('button:not(:disabled)')?.focus())

function run(action: (t: NonNullable<typeof track.value>) => unknown) {
  const t = track.value
  close()
  if (t) action(t)
}
</script>

<template>
  <div
    v-if="menu && track"
    ref="root"
    role="menu"
    :aria-label="`Spur ${track.name}`"
    class="fixed z-50 flex w-56 flex-col rounded-sm border bg-panel py-1 text-sm shadow-edge"
    :style="{ left: `${Math.min(menu.x, width - 232)}px`, top: `${Math.min(menu.y, height - 200)}px` }"
    @keydown.escape="close"
  >
    <p class="truncate px-3 pb-1 pt-0.5 text-xs text-text-muted">{{ track.name }}</p>
    <button role="menuitem" class="flex h-9 items-center gap-2 px-3 hover:bg-raised disabled:opacity-50" :disabled="!mine" :title="why" @click="run(actions.rename)">
      <PencilIcon class="size-4" aria-hidden="true" /><span class="flex-1 text-left">Umbenennen</span><kbd class="font-mono text-xs text-text-muted">F2</kbd>
    </button>
    <button role="menuitem" class="flex h-9 items-center gap-2 px-3 hover:bg-raised disabled:opacity-50" :disabled="!mine" :title="why" @click="run(actions.chooseSound)">
      <SoundIcon class="size-4" aria-hidden="true" />Sound wechseln …
    </button>
    <button role="menuitem" class="flex h-9 items-center gap-2 px-3 hover:bg-raised disabled:opacity-50" :disabled="tracks.length >= MAX_TRACKS" @click="run(actions.clone)">
      <CopyIcon class="size-4" aria-hidden="true" />Klonen
    </button>
    <button role="menuitem" class="flex h-9 items-center gap-2 px-3 hover:bg-raised hover:text-destructive disabled:opacity-50" :disabled="!mine" :title="why" @click="run(actions.remove)">
      <TrashIcon class="size-4" aria-hidden="true" />Löschen
    </button>
  </div>
</template>
