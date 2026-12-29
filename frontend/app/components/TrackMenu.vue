<script setup lang="ts">
import { onClickOutside, useElementSize, useWindowSize } from '@vueuse/core'
import { Copy as CopyIcon, Headphones as SoloIcon, MessageSquare as CommentIcon, Music as SoundIcon, Pencil as PencilIcon, Trash2 as TrashIcon } from '@lucide/vue'

// The channel menu, opened where the right click was, or where a finger rested on the name. On a touch
// screen it also has what the mouse finds in the head of the channel: solo, volume and pan. Entries only the owner may use are
// greyed out for everyone else, with the reason as a tooltip. Escape or a click elsewhere closes it.
const actions = useTrackMenu()
const { menu, close } = actions
const { tracks, changeTrack } = useRoom()
const { coarse } = useWindows()
const { toggleSolo } = useTransport()
const { openPlace } = useChatPanel()
const { isMine, ownerOf } = useOwnership()

const track = computed(() => tracks.value.find(t => t.id === menu.value?.trackId))
const mine = computed(() => !!track.value && isMine(track.value))
const why = computed(() => (mine.value ? undefined : track.value?.ownerId ? `Nur ${ownerOf(track.value)?.name} ändert diese Spur` : 'Übernimm die Spur zuerst'))
const { width, height } = useWindowSize()
const root = ref<HTMLElement>()
// The menu stays inside the window, however big it is.
const { width: ownWidth, height: ownHeight } = useElementSize(root, undefined, { box: 'border-box' })
onClickOutside(root, close)
// The first entry gets the focus, so the menu works with the keyboard as well.
watch(root, el => el?.querySelector<HTMLElement>('button:not(:disabled)')?.focus())

const panText = (pan: number) => (pan === 0 ? 'Mitte' : `${Math.abs(pan)} % ${pan < 0 ? 'links' : 'rechts'}`)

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
    class="fixed z-50 flex rounded-sm border bg-panel py-1 text-sm shadow-edge"
    :class="coarse ? 'max-h-dvh w-[min(100vw-1rem,29rem)] flex-wrap overflow-y-auto' : 'w-56 flex-col'"
    :style="{ left: `${Math.max(8, Math.min(menu.x, width - ownWidth - 8))}px`, top: `${Math.max(0, Math.min(menu.y, height - ownHeight - 8))}px` }"
    @keydown.escape="close"
  >
    <p class="w-full truncate px-3 pb-1 pt-0.5 text-xs text-text-muted">{{ track.name }}</p>
    <div class="flex w-56 flex-col">
    <button role="menuitem" class="flex h-9 items-center gap-2 px-3 hover:bg-raised pointer-coarse:h-11 disabled:opacity-50" :disabled="!mine" :title="why" @click="run(actions.rename)">
      <PencilIcon class="size-4" aria-hidden="true" /><span class="flex-1 text-left">Umbenennen</span><kbd v-if="!coarse" class="font-mono text-xs text-text-muted">F2</kbd>
    </button>
    <button role="menuitem" class="flex h-9 items-center gap-2 px-3 hover:bg-raised pointer-coarse:h-11 disabled:opacity-50" :disabled="!mine" :title="why" @click="run(actions.chooseSound)">
      <SoundIcon class="size-4" aria-hidden="true" />Sound wechseln …
    </button>
    <button role="menuitem" class="flex h-9 items-center gap-2 px-3 hover:bg-raised pointer-coarse:h-11 disabled:opacity-50" :disabled="tracks.length >= MAX_TRACKS" @click="run(actions.clone)">
      <CopyIcon class="size-4" aria-hidden="true" />Klonen
    </button>
    <button role="menuitem" class="flex h-9 items-center gap-2 px-3 hover:bg-raised pointer-coarse:h-11" @click="run(t => openPlace({ kind: 'track', id: t.id }))">
      <CommentIcon class="size-4" aria-hidden="true" />Kommentieren …
    </button>
    <button role="menuitem" class="flex h-9 items-center gap-2 px-3 hover:bg-raised pointer-coarse:h-11 hover:text-destructive disabled:opacity-50" :disabled="!mine" :title="why" @click="run(actions.remove)">
      <TrashIcon class="size-4" aria-hidden="true" />Löschen
    </button>
    </div>
    <div v-if="coarse" class="flex w-56 flex-1 flex-col border-l">
      <button role="menuitem" class="flex h-11 items-center gap-2 px-3 hover:bg-raised" @click="run(t => toggleSolo(t.id))">
        <SoloIcon class="size-4" aria-hidden="true" />Solo an/aus (für mich)
      </button>
      <label class="flex h-14 flex-col justify-center px-3" :class="!mine && 'opacity-50'" :title="why">
        <span class="flex justify-between text-xs"><span>Lautstärke</span><span class="font-mono text-text-muted">{{ track.volume }} %</span></span>
        <input type="range" min="0" max="100" :value="track.volume" :disabled="!mine" class="h-8 w-full accent-text" @change="changeTrack(track.id, { volume: Number(($event.target as HTMLInputElement).value) })">
      </label>
      <label class="flex h-14 flex-col justify-center px-3" :class="!mine && 'opacity-50'" :title="why">
        <span class="flex justify-between text-xs"><span>Panorama</span><span class="font-mono text-text-muted">{{ panText(track.pan) }}</span></span>
        <input type="range" min="-100" max="100" step="5" :value="track.pan" :disabled="!mine" class="h-8 w-full accent-text" @change="changeTrack(track.id, { pan: Number(($event.target as HTMLInputElement).value) })">
      </label>
    </div>
  </div>
</template>
