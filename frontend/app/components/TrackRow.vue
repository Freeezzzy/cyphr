<script setup lang="ts">
import type { Peer } from '~/types/live'
import type { Track } from '~/types/room'

// One channel, as in the channel rack of FL Studio: its head and its steps, in groups of four
// (one beat each), then its step count. The head, from left to right:
// - the mute light: lit = I hear it; a click mutes, a right click solos (both only for me);
// - the owner badge (see TrackOwner);
// - pan and volume knobs, which only the owner turns (on a phone they are in the channel menu);
// - the channel's name: a click selects it and plays it (a melodic one opens in the piano roll),
//   a right click, or resting a finger on it, opens the channel menu (see TrackMenu);
// - open comments on it (see CommentMark), and who is pointing here.
// A melodic track shows its steps folded (lit = any note); a click on them opens the piano roll.
// Behind the steps, a grip changes the step count by dragging (see StepsHandle).
const props = defineProps<{ track: Track; focusedStep: number | null; hovers: Record<number, Peer> }>()
const emit = defineEmits<{ focus: [start: number] }>()

const roll = useRoll()
const melodic = computed(() => isMelodic(props.track.sound))
const { muted, toggleMute, toggleSolo, audition } = useTransport()
const { soundName } = useSounds()
const { changeTrack } = useRoom()
const { isMine, suggests } = useOwnership()
const menu = useTrackMenu()

const groups = computed(() => {
  const steps = [...Array(props.track.steps).keys()]
  return Array.from({ length: Math.ceil(steps.length / 4) }, (_, i) => steps.slice(i * 4, i * 4 + 4))
})
const isMuted = computed(() => !!muted.value[props.track.id])
const selected = computed(() => menu.selected.value === props.track.id)
const panText = (pan: number) => (pan === 0 ? 'Mitte' : `${Math.abs(pan)} % ${pan < 0 ? 'links' : 'rechts'}`)
// Who is pointing at this track right now, each person once.
const pointing = computed(() => [...new Map(Object.values(props.hovers).map(peer => [peer.userId, peer])).values()])

function pick() {
  menu.selected.value = props.track.id
  if (melodic.value) roll.show(props.track.id)
  else audition(props.track.sound)
}

// From the mouse: where it was clicked; from the keyboard (context menu key, Shift+F10): under the name.
const name = ref<HTMLElement>()
useTouch(() => name.value, { hold: openMenu })

function openMenu(event: Point) {
  const box = name.value!.getBoundingClientRect()
  menu.selected.value = props.track.id
  menu.open(props.track.id, event.clientX || box.left, event.clientY || box.bottom)
}
</script>

<template>
  <div role="row" class="group flex items-center gap-3">
    <div role="rowheader" class="sticky left-0 z-10 flex w-44 shrink-0 items-center gap-1 bg-panel sm:w-52 sm:pointer-fine:w-72 lg:w-72 has-[[aria-expanded=true]]:z-30">
      <button
        class="flex size-6 shrink-0 items-center justify-center rounded-full pointer-coarse:size-11"
        :aria-pressed="!isMuted"
        :aria-label="`${track.name} hören (nur für dich). Rechtsklick: solo`"
        :title="isMuted ? 'Stumm – Klick: wieder hören, Rechtsklick: solo' : 'Klick: stumm, Rechtsklick: solo'"
        @click="toggleMute(track.id)"
        @contextmenu.prevent="toggleSolo(track.id)"
      >
        <span class="size-2.5 rounded-full" :class="isMuted ? 'bg-led-off' : 'bg-text shadow-[0_0_6px_var(--text)]'" />
      </button>
      <TrackOwner :track="track" />
      <ChannelKnob class="hidden sm:pointer-fine:flex lg:flex" :value="track.pan" :min="-100" :max="100" :reset="0" bipolar :label="`Panorama ${track.name}`" :text="panText(track.pan)" :disabled="!isMine(track)" @change="pan => changeTrack(track.id, { pan })" />
      <ChannelKnob class="hidden sm:pointer-fine:flex lg:flex" :value="track.volume" :min="0" :max="100" :reset="80" :label="`Lautstärke ${track.name}`" :text="`${track.volume} %`" :disabled="!isMine(track)" @change="volume => changeTrack(track.id, { volume })" />
      <button
        ref="name"
        :data-place="`track:${track.id}`"
        class="flex h-9 min-w-0 flex-1 select-none flex-col justify-center rounded-sm border bg-raised [-webkit-touch-callout:none] px-2 text-left hover:bg-pad pointer-coarse:h-11"
        :class="selected ? 'border-text' : 'border-transparent'"
        :title="`${track.name} · ${soundName(track.sound)} · Rechtsklick: Menü`"
        @click="pick"
        @contextmenu.prevent="openMenu"
      >
        <span class="w-full truncate text-[13px] font-semibold leading-4" :class="isMuted && 'text-text-muted line-through'">{{ track.name }}</span>
        <span v-if="soundName(track.sound) !== track.name" class="hidden w-full truncate text-[11px] leading-4 text-text-muted sm:block">{{ soundName(track.sound) }}</span>
      </button>
      <CommentMark kind="track" :target-id="track.id" :name="track.name" />
      <div class="hidden w-5 -space-x-2 sm:pointer-fine:flex lg:flex" aria-hidden="true">
        <PersonBadge v-for="peer in pointing" :key="peer.userId" :name="peer.name" :color-index="peer.colorIndex" class="size-5! text-[10px]" />
      </div>
    </div>
    <div class="flex gap-2" :style="{ minWidth: 'calc(var(--groups) * (4 * var(--pad) + 6px) + (var(--groups) - 1) * 8px)' }">
      <div v-for="(group, g) in groups" :key="g" class="flex gap-0.5">
        <div v-for="start in group" :key="start" role="gridcell">
          <StepButton
            :track="track"
            :start="start"
            :summary="melodic"
            :focused="focusedStep === start"
            :hover="hovers[start]"
            @focus="emit('focus', start)"
            @expand="roll.show(track.id)"
          />
        </div>
      </div>
      <StepsHandle v-if="!suggests(track)" :track="track" />
    </div>
    <div role="gridcell">
      <StepsControl :track="track" />
    </div>
  </div>
</template>
