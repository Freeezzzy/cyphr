import { until } from '@vueuse/core'
import { encodeMp3, encodeWav } from '~/audio/encode'
import { loadPiano, pianoReady } from '~/audio/instruments'
import { toHit } from '~/audio/mixer'
import { render } from '~/audio/render'
import { sampleStatus } from '~/audio/samples'
import type { SchedulerEvent } from '~/audio/scheduler'
import type { PlayMode } from '~/types/live'

// Phones run out of memory beyond this: every minute takes about 20 MB while it is computed.
export const MAX_EXPORT_SECONDS = 600

// The song or the current pattern as an audio file, the way I hear it: with my muted tracks and
// lanes missing, and with the suggestions if I am listening to them. Made entirely in the browser.
export function useExport() {
  const { room, tracks } = useRoom()
  const { patterns, current } = usePatterns()
  const { clips, songBars, barsOf, mutedLanes } = usePlaylist()
  const { muted, preview } = useTransport()
  const { eventsAt } = useArrangement()
  const { soundName } = useSounds()

  const source = ref<PlayMode['mode']>('song')
  const repeats = ref(4)
  const format = ref<'wav' | 'mp3'>('wav')

  const pattern = computed(() => patterns.value.find(p => p.id === current.value))
  const stepSeconds = computed(() => 60 / (room.value?.bpm ?? 100) / 4)
  const steps = computed(() => (source.value === 'song' ? songBars.value : barsOf(current.value) * repeats.value) * STEPS_PER_BAR)
  const seconds = computed(() => steps.value * stepSeconds.value)

  // What is missing because I muted it, so nobody wonders about it afterwards.
  const missing = computed(() => {
    const lanes = source.value === 'song' ? [...new Set(Object.values(clips.value).map(clip => clip.lane))].filter(lane => mutedLanes.value[lane]) : []
    return [...tracks.value.filter(track => muted.value[track.id]).map(track => track.name), ...lanes.sort((a, b) => a - b).map(lane => `Playlist-Spur ${lane + 1}`)]
  })

  // Waits for the sounds that are still loading; throws with the names of those that did not arrive.
  async function soundsReady(events: SchedulerEvent[]) {
    const uploaded = [...new Set(events.map(event => event.track.sound))].filter(id => !STOCK_SOUNDS.some(stock => stock.id === id))
    await until(() => uploaded.some(id => sampleStatus.get(id) === 'loading')).toBe(false)
    const failed = uploaded.filter(id => sampleStatus.get(id) !== 'ready')
    if (events.some(event => event.track.sound === 'piano')) {
      await loadPiano()
      if (!pianoReady()) failed.push('piano')
    }
    if (failed.length) throw new Error(`Nicht geladen: ${failed.map(soundName).join(', ')}. Lade die Seite neu oder schalte die Spur stumm.`)
  }

  async function run() {
    const play: PlayMode = source.value === 'song' ? { mode: 'song' } : { mode: 'pattern', patternId: current.value }
    // Everything is read at once, so changes made while it computes do not end up in half of the file.
    const length = seconds.value
    const step = stepSeconds.value
    const extension = format.value
    const name = [room.value?.name, source.value === 'pattern' && pattern.value?.name].filter(Boolean).join(' - ')
    const events = Array.from({ length: steps.value }, (_, i) => eventsAt(play, i, muted.value, preview.value).map(event => ({ event, time: i * step }))).flat()
    if (!events.length) throw new Error('Hier klingt nichts: Es gibt keine Noten, oder alles ist stumm.')
    const hits = events.map(({ event, time }) => ({ time, hit: toHit(event, step) }))
    await soundsReady(events.map(({ event }) => event))
    const sound = await render(hits, length)
    download(extension === 'wav' ? encodeWav(sound) : await encodeMp3(sound), `${name.replace(/[\\/:*?"<>|]/g, '-')}.${extension}`)
  }

  return { source, repeats, format, pattern, songBars, seconds, missing, preview, run }
}

function download(file: Blob, name: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = name
  link.click()
  // The browser needs the address until it has started saving.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}
