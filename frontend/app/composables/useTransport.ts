import { loadPiano } from '~/audio/instruments'
import { playHit } from '~/audio/mixer'
import { stopSamples } from '~/audio/samples'
import { createScheduler, type SchedulerEvent } from '~/audio/scheduler'
import type { GlobalPlay, PlayMode } from '~/types/live'

// Playing, for myself or along with everyone (see useTogether). Mute is personal either way.
// The playhead is drawn straight into the DOM on every animation frame, not through Vue state:
// re-rendering the grid 60 times a second would cost more than the music itself.

let ctx: AudioContext | null = null
let scheduler: ReturnType<typeof createScheduler> | null = null
let frame = 0

// A position as FL Studio's time display shows it in bars: bar:beat:step, counted from 1.
export function positionText(step: number) {
  return `${Math.floor(step / STEPS_PER_BAR) + 1}:${Math.floor((step % STEPS_PER_BAR) / 4) + 1}:${(step % 4) + 1}`
}

export function useTransport() {
  const { room, tracks } = useRoom()
  const { current } = usePatterns()
  const arrangement = useArrangement()
  const { songStart, songBars } = usePlaylist()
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
      // A note is held for its length in steps at the current tempo, through its track's channel.
      const hit = ({ track, velocity, pitch, length }: SchedulerEvent, time: number) =>
        playHit(ctx!, time, { key: track.id, sound: track.sound, velocity, pitch, seconds: length * stepSeconds(), volume: track.volume, pan: track.pan })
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
      // The time display in the toolbar: where the song (or the pattern) is.
      const time = document.querySelector('[data-song-time]')
      const now = play().mode === 'song' ? at : local
      if (time && now !== null) time.textContent = positionText(now)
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

  // The song starts where I set it on the bar numbers of the playlist (behind its end: at 0).
  async function playMine() {
    following.value = null
    const from = mode.value === 'song' && songStart.value < songBars.value ? songStart.value : 0
    if (await unlocked()) begin(undefined, from * STEPS_PER_BAR)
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
    if (await unlocked()) playHit(ctx, ctx.currentTime, { key: 'audition', sound: soundId, velocity: DEFAULT_VELOCITY, pitch, seconds: 4 * stepSeconds() })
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

  // Solo as in FL Studio (right click on the mute light): only this track sounds, all others are muted.
  // If it already is the only one sounding, everything sounds again. Personal, like mute.
  function toggleSolo(trackId: string) {
    const alone = tracks.value.every(track => !!muted.value[track.id] === (track.id !== trackId))
    muted.value = Object.fromEntries(tracks.value.map(track => [track.id, !alone && track.id !== trackId]))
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
    toggleSolo,
    togglePreview: () => (preview.value = !preview.value),
  }
}
