import { playSound } from '~/audio/drumSynth'
import { createScheduler } from '~/audio/scheduler'

// Playing for myself: only this browser makes sound. Mute is personal as well.
// The playhead is drawn straight into the DOM on every animation frame, not through Vue state:
// re-rendering the grid 60 times a second would cost more than the music itself.
const BAR = 16

let ctx: AudioContext | null = null
let scheduler: ReturnType<typeof createScheduler> | null = null
let frame = 0

export function useTransport() {
  const { room, tracks, notes, suggestions } = useRoom()
  const playing = useState('playing', () => false)
  const muted = useState<Record<string, boolean>>('muted', () => ({}))
  // Hearing open suggestions as if they were accepted, to decide about them. Personal, like mute.
  const preview = useState('previewSuggestions', () => false)

  // Browsers only allow sound after a click; the context is created (and unlocked) on the first play.
  function audio() {
    if (!ctx) {
      ctx = new AudioContext()
      const out = ctx.createDynamicsCompressor()
      out.connect(ctx.destination)
      scheduler = createScheduler(ctx, (sound, time, velocity) => playSound(ctx!, out, sound, time, velocity), () => ({
        bpm: room.value?.bpm ?? 100,
        tracks: tracks.value,
        velocityAt: (trackId, step) => {
          const key = stepKey(trackId, step)
          const suggestion = preview.value ? suggestions.value[key] : undefined
          if (suggestion) return suggestion.wanted ? 100 : undefined
          return notes.value[key]
        },
        muted: trackId => !!muted.value[trackId],
      }))
    }
    return { ctx, scheduler: scheduler! }
  }

  let shown = -1
  function draw() {
    const step = scheduler?.audibleStep()
    if (step !== undefined && step !== shown) {
      shown = step
      document.querySelectorAll('[data-now]').forEach(element => element.removeAttribute('data-now'))
      for (const track of tracks.value) {
        document.querySelector(`[data-track="${track.id}"][data-step="${step % track.steps}"]`)?.setAttribute('data-now', '')
      }
      const progress = document.querySelector<HTMLElement>('[data-loop-progress]')
      if (progress) progress.style.transform = `scaleX(${((step % BAR) + 1) / BAR})`
    }
    frame = requestAnimationFrame(draw)
  }

  async function play() {
    const { ctx, scheduler } = audio()
    await ctx.resume()
    scheduler.start()
    playing.value = true
    shown = -1
    frame = requestAnimationFrame(draw)
  }

  function stop() {
    scheduler?.stop()
    cancelAnimationFrame(frame)
    document.querySelectorAll('[data-now]').forEach(element => element.removeAttribute('data-now'))
    const progress = document.querySelector<HTMLElement>('[data-loop-progress]')
    if (progress) progress.style.transform = 'scaleX(0)'
    playing.value = false
  }

  function toggleMute(trackId: string) {
    muted.value = { ...muted.value, [trackId]: !muted.value[trackId] }
  }

  return {
    playing: readonly(playing),
    muted: readonly(muted),
    preview: readonly(preview),
    play,
    stop,
    toggle: () => (playing.value ? stop() : play()),
    toggleMute,
    togglePreview: () => (preview.value = !preview.value),
  }
}
