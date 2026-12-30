// Plays in time. A browser timer alone is too unsteady for music (it can be late by tens of
// milliseconds), so this is a lookahead scheduler: every TICK ms it looks LOOKAHEAD seconds
// ahead and books every step that falls into that window on the audio clock, which is exact.
// A step is a sixteenth note. The scheduler only counts steps; what sounds on a step
// (a pattern in a loop, or the song) is worked out elsewhere (see useArrangement).
const TICK = 25
const LOOKAHEAD = 0.1

// volume and pan: the knobs of the track's channel (see mixer.ts).
export type SchedulerTrack = { id: string; sound: string; volume: number; pan: number }
// length: how many steps the note is held. offset: only for a loop, how many steps it has been playing.
export type SchedulerEvent = { track: SchedulerTrack; pitch: number; velocity: number; length: number; offset?: number }
export type SchedulerState = {
  bpm: number
  // Everything that sounds on this step. Asked anew every step, so changes are heard right away.
  eventsAt: (step: number) => SchedulerEvent[]
}

export function createScheduler(ctx: AudioContext, play: (event: SchedulerEvent, time: number) => void, state: () => SchedulerState) {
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
      for (const event of state().eventsAt(nextStep)) play(event, nextTime)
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
