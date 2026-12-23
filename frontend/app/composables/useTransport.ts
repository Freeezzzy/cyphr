import { playSound } from '~/audio/drumSynth'
import { loadPiano, playInstrument } from '~/audio/instruments'
import { getSample, playSample, stopSamples } from '~/audio/samples'
import { createScheduler, type SchedulerTrack } from '~/audio/scheduler'
import type { GlobalPlay } from '~/types/live'

// Playing, for myself or along with everyone (see useTogether). Mute is personal either way.
// The playhead is drawn straight into the DOM on every animation frame, not through Vue state:
// re-rendering the grid 60 times a second would cost more than the music itself.

let ctx: AudioContext | null = null
let scheduler: ReturnType<typeof createScheduler> | null = null
let frame = 0
let out: AudioNode | null = null

// Melodic tracks look at these pitches (C1–C8); a drum only at its one pitch.
const MELODIC_PITCHES = Array.from({ length: 85 }, (_, i) => 24 + i)

// A stock sound by name, or an uploaded one by its id. key: which earlier hit it cuts off.
// stepSeconds: how long one step lasts, so held notes follow the tempo.
function sound(ctx: AudioContext, key: string, soundId: string, time: number, velocity: number, pitch: number, stepSeconds: number) {
  const sample = getSample(soundId)
  if (sample) playSample(ctx, out!, key, sample, time, velocity)
  else if (isMelodic(soundId)) playInstrument(ctx, out!, soundId, time, velocity, pitch, stepSeconds)
  else playSound(ctx, out!, soundId, time, velocity)
}

export function useTransport() {
  const { room, tracks, notes, suggestions } = useRoom()
  const playing = useState('playing', () => false)
  const muted = useState<Record<string, boolean>>('muted', () => ({}))
  // Hearing open suggestions as if they were accepted, to decide about them. Personal, like mute.
  const preview = useState('previewSuggestions', () => false)
  // The start (server clock) of the play for everyone that this browser plays along with, or null.
  const following = useState<number | null>('following', () => null)
  // The browser did not allow sound yet: it needs one click on the page first.
  const blocked = useState('audioBlocked', () => false)
  const clock = useClock()

  function stepSeconds() {
    return 60 / (room.value?.bpm ?? 100) / 4
  }

  // Browsers only allow sound after a click; the context is created (and unlocked) on the first play.
  function audio() {
    if (!ctx) {
      ctx = new AudioContext()
      out = ctx.createDynamicsCompressor()
      out.connect(ctx.destination)
      const play = (track: SchedulerTrack, time: number, velocity: number, pitch: number) =>
        sound(ctx!, track.id, track.sound, time, velocity, pitch, stepSeconds())
      scheduler = createScheduler(ctx, play, () => ({
        bpm: room.value?.bpm ?? 100,
        tracks: tracks.value,
        notesAt: (track, step) => {
          const found = []
          for (const pitch of isMelodic(track.sound) ? MELODIC_PITCHES : [DEFAULT_PITCH]) {
            const key = stepKey(track.id, step, pitch)
            const suggestion = preview.value ? suggestions.value[key] : undefined
            const velocity = suggestion ? (suggestion.wanted ? 100 : undefined) : notes.value[key]
            if (velocity !== undefined) found.push({ pitch, velocity })
          }
          return found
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
        // A melodic track lights its column in the piano roll as well.
        document.querySelectorAll(`[data-track="${track.id}"][data-step="${step % track.steps}"]`).forEach(element => element.setAttribute('data-now', ''))
      }
      // The LED row above the grid runs as long as the longest track.
      const ruler = document.querySelectorAll('[data-ruler-step]').length
      if (ruler) document.querySelector(`[data-ruler-step="${step % ruler}"]`)?.setAttribute('data-now', '')
    }
    frame = requestAnimationFrame(draw)
  }

  // Without a click on the page the browser keeps the sound off; resume() then never finishes.
  async function unlocked() {
    const { ctx } = audio()
    await Promise.race([ctx.resume(), new Promise(resolve => setTimeout(resolve, 300))])
    blocked.value = ctx.state !== 'running'
    return !blocked.value
  }

  function begin(startTime?: number, firstStep?: number) {
    scheduler!.start(startTime, firstStep)
    playing.value = true
    shown = -1
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(draw)
  }

  async function play() {
    following.value = null
    if (await unlocked()) begin()
  }

  // Plays along with everyone. Who comes late starts at the next step that is still to come,
  // at exactly the moment it would have come had they been there from the start.
  async function follow(global: GlobalPlay) {
    following.value = global.startAt
    if (!(await unlocked()) || following.value !== global.startAt) return
    const stepMs = 60_000 / global.bpm / 4
    const lateBy = clock.serverNow() + 50 - global.startAt
    const firstStep = Math.max(0, Math.ceil(lateBy / stepMs))
    begin(clock.toAudioTime(ctx!, global.startAt + firstStep * stepMs), firstStep)
  }

  // Plays one sound once right now, to hear it while choosing.
  async function audition(soundId: string) {
    const { ctx } = audio()
    if (soundId === 'piano') await loadPiano()
    if (await unlocked()) sound(ctx, 'audition', soundId, ctx.currentTime, 100, DEFAULT_PITCH, stepSeconds())
  }

  function stop() {
    scheduler?.stop()
    stopSamples()
    cancelAnimationFrame(frame)
    document.querySelectorAll('[data-now]').forEach(element => element.removeAttribute('data-now'))
    playing.value = false
    following.value = null
  }

  function toggleMute(trackId: string) {
    muted.value = { ...muted.value, [trackId]: !muted.value[trackId] }
  }

  return {
    playing: readonly(playing),
    muted: readonly(muted),
    preview: readonly(preview),
    following: readonly(following),
    blocked: readonly(blocked),
    play,
    follow,
    audition,
    stop,
    toggle: () => (playing.value ? stop() : play()),
    toggleMute,
    togglePreview: () => (preview.value = !preview.value),
  }
}
