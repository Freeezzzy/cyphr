import { drive } from './drive'

// The stock drum kit, synthesized with the Web Audio API: no sample files to load, no licenses.
// Every sound is a short recipe of oscillators, noise and filters with a falling volume (an envelope).
// The character is dry and a little warm: short tails, nothing above 10 kHz except the hats.
export type Sound = 'kick' | 'hardkick' | 'snare' | 'clap' | 'hat' | 'openhat' | 'rim' | 'bass'

// One second of white noise per audio context, shared by every noisy sound.
const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>()
function noise(ctx: BaseAudioContext) {
  let buffer = noiseBuffers.get(ctx)
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    noiseBuffers.set(ctx, buffer)
  }
  return buffer
}

// Sends a source through a gain that starts at peak and falls to silence after decay seconds.
// Once the source has ended, the gain is taken off the mixer, or finished hits would pile up there.
function envelope(ctx: BaseAudioContext, source: AudioScheduledSourceNode, out: AudioNode, time: number, peak: number, decay: number) {
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(peak, time)
  gain.gain.exponentialRampToValueAtTime(0.001, time + decay)
  gain.connect(out)
  source.onended = () => gain.disconnect()
  return gain
}

function tone(ctx: BaseAudioContext, out: AudioNode, time: number, type: OscillatorType, from: number, to: number, sweep: number, peak: number, decay: number) {
  const osc = ctx.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(from, time)
  osc.frequency.exponentialRampToValueAtTime(to, time + sweep)
  osc.connect(envelope(ctx, osc, out, time, peak, decay))
  osc.start(time)
  osc.stop(time + decay + 0.05)
}

function hiss(ctx: BaseAudioContext, out: AudioNode, time: number, filter: BiquadFilterType, frequency: number, peak: number, decay: number) {
  const source = ctx.createBufferSource()
  source.buffer = noise(ctx)
  const shape = ctx.createBiquadFilter()
  shape.type = filter
  shape.frequency.value = frequency
  source.connect(shape).connect(envelope(ctx, source, out, time, peak, decay))
  source.start(time)
  source.stop(time + decay + 0.05)
}

const RECIPES: Record<Sound, (ctx: BaseAudioContext, out: AudioNode, time: number, level: number) => void> = {
  kick: (ctx, out, t, v) => tone(ctx, out, t, 'sine', 150, 45, 0.12, v, 0.45),
  // A kick driven into distortion: a hard click, then a long, squashed body.
  hardkick: (ctx, out, t, v) => {
    tone(ctx, drive(ctx, out, 5, 0.75, 4500), t, 'sine', 320, 48, 0.08, v, 0.42)
    hiss(ctx, out, t, 'highpass', 3000, v * 0.25, 0.015)
  },
  bass: (ctx, out, t, v) => tone(ctx, out, t, 'sine', 90, 50, 0.06, v * 0.9, 1.1),
  snare: (ctx, out, t, v) => {
    tone(ctx, out, t, 'triangle', 220, 160, 0.05, v * 0.5, 0.12)
    hiss(ctx, out, t, 'highpass', 1200, v * 0.6, 0.2)
  },
  clap: (ctx, out, t, v) => {
    // Several hands, a few milliseconds apart, then the room.
    for (const offset of [0, 0.012, 0.024]) hiss(ctx, out, t + offset, 'bandpass', 1300, v * 0.7, 0.03)
    hiss(ctx, out, t + 0.03, 'bandpass', 1300, v * 0.5, 0.18)
  },
  hat: (ctx, out, t, v) => hiss(ctx, out, t, 'highpass', 7500, v * 0.35, 0.05),
  openhat: (ctx, out, t, v) => hiss(ctx, out, t, 'highpass', 7000, v * 0.3, 0.32),
  rim: (ctx, out, t, v) => {
    tone(ctx, out, t, 'triangle', 1700, 1500, 0.02, v * 0.5, 0.04)
    hiss(ctx, out, t, 'bandpass', 2500, v * 0.3, 0.02)
  },
}

// Plays one hit at an exact time on the audio clock. velocity: 0–127 like MIDI.
export function playSound(ctx: BaseAudioContext, out: AudioNode, sound: string, time: number, velocity = 100) {
  RECIPES[sound as Sound]?.(ctx, out, time, velocity / 127)
}
