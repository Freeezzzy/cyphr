// The server's clock, as seen from this browser. Playing for everyone needs one common time:
// the server says "start at 12:00:00.800", and every browser has to know what that is on its own clock.
// It asks a few times what time the server has, and keeps the answer that came back fastest:
// the shorter the round trip, the less the network can have distorted it.
const SAMPLES = 5
const SAMPLE_GAP = 150
const RESYNC = 30_000

let offset = 0
let bestRoundTrip = Infinity
let timer: ReturnType<typeof setInterval> | undefined

function clientNow() {
  return performance.timeOrigin + performance.now()
}

export function useClock() {
  const { send } = useLive()

  // Takes a fresh set of samples now and every RESYNC ms, because clocks drift.
  function start() {
    stop()
    const sample = () => {
      bestRoundTrip = Infinity
      for (let i = 0; i < SAMPLES; i++) setTimeout(() => send({ type: 'time', sent: clientNow() }), i * SAMPLE_GAP)
    }
    sample()
    timer = setInterval(sample, RESYNC)
  }

  function stop() {
    clearInterval(timer)
  }

  // The answer arrived: assume the server read its clock halfway through the round trip.
  function receive(sent: number, server: number) {
    const now = clientNow()
    const roundTrip = now - sent
    if (roundTrip > bestRoundTrip) return
    bestRoundTrip = roundTrip
    offset = server - (sent + roundTrip / 2)
  }

  function serverNow() {
    return clientNow() + offset
  }

  // A moment on the server clock (ms) as a moment on this audio clock (s). The output latency
  // (Bluetooth speakers can add 200 ms) is subtracted, so the sound leaves the speaker on time.
  function toAudioTime(ctx: AudioContext, serverTime: number) {
    return ctx.currentTime + (serverTime - serverNow()) / 1000 - (ctx.outputLatency || ctx.baseLatency || 0)
  }

  return { start, stop, receive, serverNow, toAudioTime }
}
