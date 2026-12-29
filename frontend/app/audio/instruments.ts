import { drive } from './drive'
import { decode } from './samples'

// The melodic stock sounds. Piano is recorded (a synthesized piano sounds cheap): one sample every
// three semitones, the notes in between are the nearest sample played slightly faster or slower.
// Bass, lead and pad are synthesized. duration: how long the note is held in seconds (its length in
// steps at the current tempo), as a key held down; then each sound fades out in its own release.
const NAMES: [string, number][] = [['C', 0], ['Ds', 3], ['Fs', 6], ['A', 9]]
const PIANO = [2, 3, 4, 5, 6].flatMap(octave => NAMES.map(([name, semitone]) => ({ file: `${name}${octave}`, pitch: (octave + 1) * 12 + semitone })))
const pianoBuffers = new Map<number, AudioBuffer>()
let pianoLoading: Promise<void> | undefined

// Loaded once, in the background, as soon as a piano is in the room; until then the piano is silent.
// A failure is not retried on every call (that would be a request storm); reloading the page tries again.
export function loadPiano() {
  pianoLoading ??= Promise.all(PIANO.map(async ({ file, pitch }) => {
    const response = await fetch(`/piano/${file}.mp3`)
    if (!response.ok) throw new Error(`HTTP ${response.status} for ${file}`)
    pianoBuffers.set(pitch, await decode(await response.arrayBuffer()))
  })).then(() => {}, error => console.error('Loading the piano failed:', error))
  return pianoLoading
}

// Whether every piano sample has arrived: an export must not miss notes.
export const pianoReady = () => pianoBuffers.size === PIANO.length

function frequency(pitch: number) {
  return 440 * 2 ** ((pitch - 69) / 12)
}

// A gain that rises in attack seconds, holds until release starts, then falls to silence.
function envelope(ctx: BaseAudioContext, out: AudioNode, time: number, peak: number, attack: number, hold: number, release: number) {
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0, time)
  gain.gain.linearRampToValueAtTime(peak, time + attack)
  gain.gain.setValueAtTime(peak, time + attack + hold)
  gain.gain.linearRampToValueAtTime(0, time + attack + hold + release)
  gain.connect(out)
  return { gain, end: time + attack + hold + release }
}

function piano(ctx: BaseAudioContext, out: AudioNode, time: number, v: number, pitch: number, duration: number) {
  loadPiano()
  if (!pianoBuffers.size) return
  const nearest = [...pianoBuffers.keys()].reduce((best, p) => (Math.abs(p - pitch) < Math.abs(best - pitch) ? p : best))
  const source = ctx.createBufferSource()
  source.buffer = pianoBuffers.get(nearest)!
  source.playbackRate.value = 2 ** ((pitch - nearest) / 12)
  // Held as long as the note, then released like a key let go.
  const { gain, end } = envelope(ctx, out, time, v, 0.002, duration, 0.4)
  source.connect(gain)
  // Off the mixer once it has ended (as in drumSynth.ts).
  source.onended = () => gain.disconnect()
  source.start(time)
  source.stop(end)
}

// Detuned sawtooth oscillators through a low-pass filter: the classic synth sound.
function saws(ctx: BaseAudioContext, out: AudioNode, time: number, end: number, pitch: number, detunes: number[], cutoff: number) {
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = cutoff
  filter.connect(out)
  for (const detune of detunes) {
    const osc = ctx.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.value = frequency(pitch)
    osc.detune.value = detune
    osc.connect(filter)
    osc.start(time)
    osc.stop(end)
    osc.onended = () => out.disconnect()
  }
  return filter
}

function lead(ctx: BaseAudioContext, out: AudioNode, time: number, v: number, pitch: number, duration: number) {
  const { gain, end } = envelope(ctx, out, time, v * 0.18, 0.005, duration * 0.8, 0.08)
  const filter = saws(ctx, gain, time, end, pitch, [-7, 7], 3200)
  filter.frequency.setValueAtTime(3200, time)
  filter.frequency.exponentialRampToValueAtTime(1200, time + 0.15)
}

function pad(ctx: BaseAudioContext, out: AudioNode, time: number, v: number, pitch: number, duration: number) {
  const { gain, end } = envelope(ctx, out, time, v * 0.12, 0.12, Math.max(0, duration - 0.12), 0.6)
  saws(ctx, gain, time, end, pitch, [-12, 0, 12], 1400)
}

// A dark sawtooth for the bite and a sine for the weight, so small speakers let the line through as well.
function synthbass(ctx: BaseAudioContext, out: AudioNode, time: number, v: number, pitch: number, duration: number) {
  const { gain, end } = envelope(ctx, out, time, v * 0.25, 0.005, duration * 0.85, 0.06)
  const filter = saws(ctx, gain, time, end, pitch, [0], 900)
  filter.frequency.setValueAtTime(900, time)
  filter.frequency.exponentialRampToValueAtTime(300, time + 0.2)
  const sub = ctx.createOscillator()
  sub.frequency.value = frequency(pitch)
  sub.connect(gain)
  sub.start(time)
  sub.stop(end)
}

// The rumble under a hard kick: a very low, distorted tone with little above it.
function rumble(ctx: BaseAudioContext, out: AudioNode, time: number, v: number, pitch: number, duration: number) {
  const { gain, end } = envelope(ctx, drive(ctx, out, 4, 0.34, 420), time, v * 0.6, 0.008, duration * 0.7, 0.05)
  saws(ctx, gain, time, end, pitch, [0, 9], 260)
}

// The squelch of an acid bass line: a sharp resonance that sweeps down with every note, then distortion.
function acid(ctx: BaseAudioContext, out: AudioNode, time: number, v: number, pitch: number, duration: number) {
  const { gain, end } = envelope(ctx, drive(ctx, out, 3, 0.3, 6000), time, v * 0.35, 0.003, duration * 0.8, 0.04)
  const filter = saws(ctx, gain, time, end, pitch, [0], 3000)
  filter.Q.value = 14
  filter.frequency.setValueAtTime(3000, time)
  filter.frequency.exponentialRampToValueAtTime(350, time + 0.16)
}

// Many saws side by side, wide open and driven: the lead and the stabs of rave and trance.
function rave(ctx: BaseAudioContext, out: AudioNode, time: number, v: number, pitch: number, duration: number) {
  const { gain, end } = envelope(ctx, drive(ctx, out, 2, 0.58, 7000), time, v * 0.14, 0.004, duration * 0.85, 0.09)
  const filter = saws(ctx, gain, time, end, pitch, [-22, -9, 0, 9, 22], 6500)
  filter.frequency.setValueAtTime(6500, time)
  filter.frequency.exponentialRampToValueAtTime(2200, time + 0.25)
}

const INSTRUMENTS: Record<string, typeof lead> = { synthbass, rumble, acid, rave, piano, lead, pad }

// Plays one note at an exact time. velocity 0–127 and pitch as MIDI (60 = C4).
export function playInstrument(ctx: BaseAudioContext, out: AudioNode, sound: string, time: number, velocity: number, pitch: number, duration: number) {
  INSTRUMENTS[sound]?.(ctx, out, time, velocity / 127, pitch, duration)
}
