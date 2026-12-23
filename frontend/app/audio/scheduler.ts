// Plays the pattern in time. A browser timer alone is too unsteady for music (it can be late by
// tens of milliseconds), so this is a lookahead scheduler: every TICK ms it looks LOOKAHEAD seconds
// ahead and books every step that falls into that window on the audio clock, which is exact.
// A step is a sixteenth note. All tracks share one global step count; a track with fewer steps
// simply starts over sooner (global step modulo its length): that is the polymeter.
const TICK = 25
const LOOKAHEAD = 0.1

export type SchedulerTrack = { id: string; sound: string; steps: number }
export type SchedulerState = {
  bpm: number
  tracks: readonly SchedulerTrack[]
  // The notes on this step of this track (one for a drum, a chord for a melodic track).
  // Asked anew every step, so changes are heard right away.
  notesAt: (track: SchedulerTrack, step: number) => { pitch: number; velocity: number }[]
  muted: (trackId: string) => boolean
}

export function createScheduler(ctx: AudioContext, play: (track: SchedulerTrack, time: number, velocity: number, pitch: number) => void, state: () => SchedulerState) {
  let timer: ReturnType<typeof setInterval> | undefined
  let nextStep = 0
  let nextTime = 0
  // Which global step sounds when, so the screen can show the step that is audible right now.
  let booked: { step: number; time: number }[] = []

  function stepDuration() {
    return 60 / state().bpm / 4
  }

  function book() {
    while (nextTime < ctx.currentTime + LOOKAHEAD) {
      const { tracks, notesAt, muted } = state()
      for (const track of tracks) {
        if (muted(track.id)) continue
        for (const note of notesAt(track, nextStep % track.steps)) play(track, nextTime, note.velocity, note.pitch)
      }
      booked.push({ step: nextStep, time: nextTime })
      nextStep++
      // Reading the tempo per step: a change is heard from the next step on.
      nextTime += stepDuration()
    }
    booked = booked.filter(entry => entry.time > ctx.currentTime - 1)
  }

  // startTime on the audio clock. Starting everyone at the same time only needs the same startTime.
  // firstStep: for joining in later, at the step that is due at startTime.
  function start(startTime = ctx.currentTime + 0.05, firstStep = 0) {
    stop()
    nextStep = firstStep
    nextTime = startTime
    booked = []
    book()
    timer = setInterval(book, TICK)
  }

  function stop() {
    clearInterval(timer)
    timer = undefined
    booked = []
  }

  // The global step that is audible right now, or undefined if nothing plays yet.
  function audibleStep() {
    const now = ctx.currentTime
    let current: number | undefined
    for (const entry of booked) if (entry.time <= now) current = entry.step
    return current
  }

  return { start, stop, audibleStep, isRunning: () => timer !== undefined }
}
