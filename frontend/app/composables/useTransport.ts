import { playSound } from '~/audio/drumSynth'
import { loadPiano, playInstrument } from '~/audio/instruments'
import { getSample, playSample, stopSamples } from '~/audio/samples'
import { createScheduler, type SchedulerEvent } from '~/audio/scheduler'
import type { GlobalPlay, PlayMode } from '~/types/live'

// Playing, for myself or along with everyone (see useTogether). Mute is personal either way.
// The playhead is drawn straight into the DOM on every animation frame, not through Vue state:
// re-rendering the grid 60 times a second would cost more than the music itself.

let ctx: AudioContext | null = null
let scheduler: ReturnType<typeof createScheduler> | null = null
let frame = 0
let out: AudioNode | null = null

// A stock sound by name, or an uploaded one by its id. key: which earlier hit it cuts off.
// seconds: how long the note is held, from its length in steps and the tempo.
function sound(ctx: AudioContext, key: string, soundId: string, time: number, velocity: number, pitch: number, seconds: number) {
  const sample = getSample(soundId)
  if (sample) playSample(ctx, out!, key, sample, time, velocity)
  else if (isMelodic(soundId)) playInstrument(ctx, out!, soundId, time, velocity, pitch, seconds)
  else playSound(ctx, out!, soundId, time, velocity)
}

export function useTransport() {
  const { room, tracks } = useRoom()
  const { current } = usePatterns()
  const arrangement = useArrangement()
  const playing = useState('playing', () => false)
  // PAT: the pattern I am working on, in a loop. SONG: the playlist. Personal, like mute.
  const mode = useState<PlayMode['mode']>('playMode', () => 'pattern')
  const muted = useState<Record<string, boolean>>('muted', () => ({}))
  // Hearing open suggestions as if they were accepted, to decide about them. Personal, like mute.
  const preview = useState('previewSuggestions', () => false)
  // The start (server clock) of the play for everyone that this browser plays along with, or null,
  // and what is played for everyone (a pattern or the song).
  const following = useState<number | null>('following', () => null)
  const followed = useState<PlayMode | null>('followedPlay', () => null)
  // The browser did not allow sound yet: it needs one click on the page first.
  const blocked = useState('audioBlocked', () => false)
  const clock = useClock()

  // What sounds right now: what everyone plays, or my own choice.
  function play(): PlayMode {
    if (following.value !== null && followed.value) return followed.value
    return mode.value === 'song' ? { mode: 'song' } : { mode: 'pattern', patternId: current.value }
  }

  function stepSeconds() {
    return 60 / (room.value?.bpm ?? 100) / 4
  }

  // Browsers only allow sound after a click; the context is created (and unlocked) on the first play.
  function audio() {
    if (!ctx) {
      ctx = new AudioContext()
      out = ctx.createDynamicsCompressor()
      out.connect(ctx.destination)
      const hit = (event: SchedulerEvent, time: number) =>
        sound(ctx!, event.track.id, event.track.sound, time, event.velocity, event.pitch, event.length * stepSeconds())
      scheduler = createScheduler(ctx, hit, () => ({
        bpm: room.value?.bpm ?? 100,
        eventsAt: step => arrangement.eventsAt(play(), step, muted.value, preview.value),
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
      // The channel rack lights up only while the pattern on screen sounds (in the song: while one of its clips plays).
      const local = arrangement.patternStep(play(), current.value, step)
      if (local !== null) {
        for (const track of tracks.value) {
          // A melodic track lights its column in the piano roll as well.
          document.querySelectorAll(`[data-track="${track.id}"][data-step="${local % track.steps}"]`).forEach(element => element.setAttribute('data-now', ''))
        }
        // The LED row above the grid runs as long as the longest track.
        const ruler = document.querySelectorAll('[data-ruler-step]').length
        if (ruler) document.querySelector(`[data-ruler-step="${local % ruler}"]`)?.setAttribute('data-now', '')
      }
      // The line in the piano roll, in steps of the track it shows, while the pattern on screen sounds.
      const roll = document.querySelector<HTMLElement>('[data-roll-playhead]')
      const rolled = tracks.value.find(track => track.id === roll?.dataset.rollPlayhead)
      if (roll) {
        roll.hidden = local === null || !rolled
        roll.style.setProperty('--step', String(local !== null && rolled ? local % rolled.steps : 0))
      }
      // The playhead of the playlist, in bars, only while the song plays.
      const head = document.querySelector<HTMLElement>('[data-song-playhead]')
      const at = play().mode === 'song' ? arrangement.songStep(step) : null
      if (head) {
        head.hidden = at === null
        head.style.setProperty('--bar', String((at ?? 0) / STEPS_PER_BAR))
      }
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

  async function playMine() {
    following.value = null
    if (await unlocked()) begin()
  }

  // Plays along with everyone. Who comes late starts at the next step that is still to come,
  // at exactly the moment it would have come had they been there from the start.
  async function follow(global: GlobalPlay) {
    following.value = global.startAt
    followed.value = global.mode === 'song' ? { mode: 'song' } : { mode: 'pattern', patternId: global.patternId }
    if (!(await unlocked()) || following.value !== global.startAt) return
    const stepMs = 60_000 / global.bpm / 4
    const lateBy = clock.serverNow() + 50 - global.startAt
    const firstStep = Math.max(0, Math.ceil(lateBy / stepMs))
    begin(clock.toAudioTime(ctx!, global.startAt + firstStep * stepMs), firstStep)
  }

  // Plays one sound once right now, held for a beat, to hear it while choosing (or a key of the piano roll).
  async function audition(soundId: string, pitch = DEFAULT_PITCH) {
    const { ctx } = audio()
    if (soundId === 'piano') await loadPiano()
    if (await unlocked()) sound(ctx, 'audition', soundId, ctx.currentTime, DEFAULT_VELOCITY, pitch, 4 * stepSeconds())
  }

  function stop() {
    scheduler?.stop()
    stopSamples()
    cancelAnimationFrame(frame)
    document.querySelectorAll('[data-now]').forEach(element => element.removeAttribute('data-now'))
    document.querySelectorAll('[data-song-playhead], [data-roll-playhead]').forEach(element => element.setAttribute('hidden', ''))
    playing.value = false
    following.value = null
  }

  function toggleMute(trackId: string) {
    muted.value = { ...muted.value, [trackId]: !muted.value[trackId] }
  }

  return {
    playing: readonly(playing),
    mode: readonly(mode),
    // What sounds right now (for proposing it to everyone).
    play,
    muted: readonly(muted),
    preview: readonly(preview),
    following: readonly(following),
    blocked: readonly(blocked),
    follow,
    audition,
    stop,
    toggle: () => (playing.value ? stop() : playMine()),
    // Switching while I play for myself starts over, so the song begins at its start.
    setMode: (value: PlayMode['mode']) => {
      mode.value = value
      if (playing.value && following.value === null) playMine()
    },
    toggleMute,
    togglePreview: () => (preview.value = !preview.value),
  }
}
