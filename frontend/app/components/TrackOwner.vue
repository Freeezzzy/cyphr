<script setup lang="ts">
import { onClickOutside } from '@vueuse/core'
import { Lock as LockIcon, Plus as PlusIcon } from '@lucide/vue'
import type { Track } from '~/types/room'

// Who owns the track, at the start of its head. Free: a dashed circle with +, one click claims it.
// Mine: my badge, which opens the owner's choices (lock, sound, release). Someone else's: their badge, nothing to click.
// A small lock on the badge shows to everyone that only the owner changes this track in this pattern.
const props = defineProps<{ track: Track }>()
const { ownerOf, isMine, claim, release, setLocked } = useOwnership()
const { chooseSound } = useTrackDialog()

const owner = computed(() => ownerOf(props.track))
const open = ref(false)
const root = ref<HTMLElement>()
onClickOutside(root, () => (open.value = false))

function choose(action: () => void) {
  action()
  open.value = false
}
</script>

<template>
  <div ref="root" class="relative" @keydown.escape="open = false">
    <button
      v-if="!track.ownerId"
      class="flex size-9 items-center justify-center rounded-full hover:bg-raised pointer-coarse:size-11"
      :aria-label="`${track.name} übernehmen`"
      :title="`${track.name} übernehmen`"
      @click="claim(track)"
    >
      <span class="flex size-7 items-center justify-center rounded-full border border-dashed border-line text-text-muted">
        <PlusIcon class="size-4" aria-hidden="true" />
      </span>
    </button>
    <component
      :is="isMine(track) ? 'button' : 'span'"
      v-else
      class="relative flex size-9 items-center justify-center rounded-full pointer-coarse:size-11"
      :class="isMine(track) && 'hover:bg-raised'"
      :aria-expanded="isMine(track) ? open : undefined"
      :aria-label="isMine(track) ? `${track.name}: deine Spur, Optionen` : undefined"
      :title="owner ? `Gehört ${owner.name}${track.locked ? ' · gesperrt' : ''}` : undefined"
      @click="isMine(track) && (open = !open)"
    >
      <PersonBadge :name="owner?.name ?? '?'" :color-index="owner?.colorIndex" class="size-7!" />
      <span v-if="track.locked" class="absolute bottom-0 right-0 flex size-4 items-center justify-center rounded-full bg-surface text-pad-hi">
        <LockIcon class="size-2.5" aria-hidden="true" />
        <span class="sr-only">gesperrt</span>
      </span>
    </component>
    <div v-if="open" class="absolute left-0 top-full z-20 mt-1 flex w-64 flex-col rounded-sm border bg-panel py-1">
      <button class="h-11 px-3 text-left text-sm hover:bg-raised" @click="choose(() => setLocked(track, !track.locked))">
        {{ track.locked ? 'In diesem Pattern freigeben – alle dürfen ändern' : 'In diesem Pattern sperren – andere schlagen vor' }}
      </button>
      <button class="h-11 px-3 text-left text-sm hover:bg-raised" @click="choose(() => chooseSound(track.id))">
        Sound wechseln
      </button>
      <button class="h-11 px-3 text-left text-sm hover:bg-raised" @click="choose(() => release(track))">
        Spur freigeben
      </button>
    </div>
  </div>
</template>
