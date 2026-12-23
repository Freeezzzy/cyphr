import { playSound } from './drumSynth'
import { playInstrument } from './instruments'
import { getSample, playSample } from './samples'
import { isMelodic } from '~/composables/useSounds'

// Where the sounds go: each track has its own channel, as in the mixer of FL Studio, with its
// volume knob (a gain) and its pan knob (a stereo panner). All channels meet in one compressor,
// which keeps many hits at once from clipping. The knob values are read on every hit, so a turn
// of a knob is heard from the next note on.
let master: AudioNode | null = null
const channels = new Map<string, { gain: GainNode; pan: StereoPannerNode }>()

function output(ctx: AudioContext) {
  if (!master) {
    master = ctx.createDynamicsCompressor()
    master.connect(ctx.destination)
  }
  return master
}

// volume 0–100 is turned into a gain on a curve (squared), as volume knobs feel even to the ear.
function channel(ctx: AudioContext, trackId: string, volume: number, pan: number) {
  let node = channels.get(trackId)
  if (!node) {
    node = { gain: ctx.createGain(), pan: ctx.createStereoPanner() }
    node.gain.connect(node.pan).connect(output(ctx))
    channels.set(trackId, node)
  }
  node.gain.gain.value = (volume / 100) ** 2
  node.pan.pan.value = pan / 100
  return node.gain
}

export type Hit = { key: string; sound: string; velocity: number; pitch: number; seconds: number; volume?: number; pan?: number }

// One hit at an exact time: a stock sound by name, or an uploaded one by its id.
// key: the track, so a new hit cuts off its previous one; also the channel it goes through.
// Without knobs (hearing a sound in the browser) it goes at full volume, in the middle.
export function playHit(ctx: AudioContext, time: number, hit: Hit) {
  const out = hit.volume === undefined ? output(ctx) : channel(ctx, hit.key, hit.volume, hit.pan ?? 0)
  const sample = getSample(hit.sound)
  if (sample) playSample(ctx, out, hit.key, sample, time, hit.velocity)
  else if (isMelodic(hit.sound)) playInstrument(ctx, out, hit.sound, time, hit.velocity, hit.pitch, hit.seconds)
  else playSound(ctx, out, hit.sound, time, hit.velocity)
}
