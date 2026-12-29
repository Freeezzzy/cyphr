import { drive } from './drive'
import { envelope, frequency } from './voice'

// The sounds of a band: guitars, organ, electric piano, a bell and the long bass of an 808.

// A plucked string after Karplus and Strong: a short burst of noise runs in a circle as long as one
// swing of the string, and every round averages neighbouring values, so it gets duller and quieter
// like a real string. Worked out once per pitch.
const RATE = 44100
const strings = new Map<number, AudioBuffer>()
function string(pitch: number) {
  let buffer = strings.get(pitch)
  if (!buffer) {
    const round = Math.round(RATE / frequency(pitch))
    buffer = new AudioBuffer({ length: RATE * 3, sampleRate: RATE })
    const data = buffer.getChannelData(0)
    for (let i = 0; i <= round; i++) data[i] = Math.random() * 2 - 1
    for (let i = round + 1; i < data.length; i++) data[i] = 0.498 * (data[i - round]! + data[i - round - 1]!)
    strings.set(pitch, buffer)
  }
  return buffer
}

function pluck(ctx: BaseAudioContext, gain: GainNode, time: number, end: number, pitch: number, filter: BiquadFilterType, cutoff: number) {
  const source = ctx.createBufferSource()
  source.buffer = string(pitch)
  // The circle only has whole steps (and half a step from averaging): the speed corrects the rest.
  source.playbackRate.value = frequency(pitch) * (Math.round(RATE / frequency(pitch)) + 0.5) / RATE
  const shape = ctx.createBiquadFilter()
  shape.type = filter
  shape.frequency.value = cutoff
  source.connect(shape).connect(gain)
  source.onended = () => gain.disconnect()
  source.start(time)
  source.stop(end)
}

// All strings go through the same distortion, as in an amplifier: that is what makes a power chord growl.
export function guitar(ctx: BaseAudioContext, out: AudioNode, time: number, v: number, pitch: number, duration: number) {
  const { gain, end } = envelope(ctx, drive(ctx, out, 14, 0.3, 3600), time, v * 0.8, 0.002, duration * 0.92, 0.04)
  pluck(ctx, gain, time, end, pitch, 'lowpass', 2600)
}

// Without the low end, so a short chop on the offbeat stays thin and crisp.
export function cleanguitar(ctx: BaseAudioContext, out: AudioNode, time: number, v: number, pitch: number, duration: number) {
  const { gain, end } = envelope(ctx, out, time, v * 0.5, 0.002, duration * 0.8, 0.06)
  pluck(ctx, gain, time, end, pitch, 'highpass', 350)
}

// to: where it is heard, or the knob of another sound that it moves.
function sine(ctx: BaseAudioContext, to: AudioNode | AudioParam, time: number, end: number, hertz: number, level: number) {
  const osc = ctx.createOscillator()
  osc.frequency.value = hertz
  const gain = ctx.createGain()
  gain.gain.value = level
  osc.connect(gain).connect(to as AudioNode)
  osc.start(time)
  osc.stop(end)
  return { osc, gain }
}

// The drawbars of an organ: a few overtones, each at a fixed level, on and off like a switch.
export function organ(ctx: BaseAudioContext, out: AudioNode, time: number, v: number, pitch: number, duration: number) {
  const { gain, end } = envelope(ctx, out, time, v * 0.14, 0.004, duration * 0.85, 0.03)
  for (const [overtone, level] of [[0.5, 0.5], [1, 1], [2, 0.6], [3, 0.4], [4, 0.2]] as const) {
    sine(ctx, gain, time, end, frequency(pitch) * overtone, level).osc.onended = () => gain.disconnect()
  }
}

// Frequency modulation: one sine shakes the pitch of another, which gives the metal of a struck tine.
// ratio: how the two relate (whole = harmonic, crooked = bell). bite: how strong, only at the start.
function struck(ctx: BaseAudioContext, out: AudioNode, time: number, level: number, pitch: number, duration: number, ratio: number, bite: number, fall: number) {
  const { gain, end } = envelope(ctx, out, time, level, 0.003, duration, 0.25)
  const tone = sine(ctx, gain, time, end, frequency(pitch), 1)
  tone.gain.gain.setValueAtTime(1, time)
  tone.gain.gain.exponentialRampToValueAtTime(0.01, time + fall)
  tone.osc.onended = () => gain.disconnect()
  const shake = sine(ctx, tone.osc.frequency, time, end, frequency(pitch) * ratio, 0)
  shake.gain.gain.setValueAtTime(frequency(pitch) * bite, time)
  shake.gain.gain.exponentialRampToValueAtTime(1, time + fall / 4)
}

export function epiano(ctx: BaseAudioContext, out: AudioNode, time: number, v: number, pitch: number, duration: number) {
  struck(ctx, out, time, v * 0.22, pitch, duration, 1, 1.6, 3)
}

export function bell(ctx: BaseAudioContext, out: AudioNode, time: number, v: number, pitch: number, duration: number) {
  struck(ctx, out, time, v * 0.25, pitch, duration, 3.5, 2.2, 1.6)
}

// The 808 as a bass that plays notes: a sine that drops onto its pitch, driven so small speakers show it.
export function sub(ctx: BaseAudioContext, out: AudioNode, time: number, v: number, pitch: number, duration: number) {
  const { gain, end } = envelope(ctx, drive(ctx, out, 2.5, 0.28, 700), time, v * 0.8, 0.004, duration * 0.9, 0.06)
  const { osc } = sine(ctx, gain, time, end, frequency(pitch), 1)
  osc.frequency.setValueAtTime(frequency(pitch) * 2.5, time)
  osc.frequency.exponentialRampToValueAtTime(frequency(pitch), time + 0.05)
  osc.onended = () => gain.disconnect()
}
