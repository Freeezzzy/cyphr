import { playSound } from './drumSynth'
import { playInstrument } from './instruments'
import { getSample, playLoop, playSample } from './samples'
import type { SchedulerEvent } from './scheduler'
import { isMelodic } from '~/composables/useSounds'
import { loopBpm } from '~/utils/sampleSounds'

// Where the sounds go: each track has its own channel, as in the mixer of FL Studio, with its
// volume knob (a gain) and its pan knob (a stereo panner). All channels meet in one compressor,
// which keeps many hits at once from clipping. The knob values are read on every hit, so a turn
// of a knob is heard from the next note on.
// Every audio context has a mixer of its own: one for playing, a fresh one for each export.
type Mixer = { master: AudioNode; channels: Map<string, { gain: GainNode; pan: StereoPannerNode }> }
const mixers = new WeakMap<BaseAudioContext, Mixer>()

function mixerOf(ctx: BaseAudioContext) {
  let mixer = mixers.get(ctx)
  if (!mixer) {
    mixer = { master: ctx.createDynamicsCompressor(), channels: new Map() }
    mixer.master.connect(ctx.destination)
    mixers.set(ctx, mixer)
  }
  return mixer
}

// volume 0–100 is turned into a gain on a curve (squared), as volume knobs feel even to the ear.
function channel(ctx: BaseAudioContext, trackId: string, volume: number, pan: number) {
  const { master, channels } = mixerOf(ctx)
  let node = channels.get(trackId)
  if (!node) {
    node = { gain: ctx.createGain(), pan: ctx.createStereoPanner() }
    node.gain.connect(node.pan).connect(master)
    channels.set(trackId, node)
  }
  node.gain.gain.value = (volume / 100) ** 2
  node.pan.pan.value = pan / 100
  return node.gain
}

export type Hit = { key: string; sound: string; velocity: number; pitch: number; seconds: number; volume?: number; pan?: number; offset?: number }

// A note of the arrangement as a hit: held for its length in steps, through its track's channel.
export function toHit({ track, velocity, pitch, length, offset }: SchedulerEvent, stepSeconds: number): Hit {
  return { key: track.id, sound: track.sound, velocity, pitch, seconds: length * stepSeconds, volume: track.volume, pan: track.pan, offset }
}

// One hit at an exact time: a stock sound by name, or a recorded or uploaded one by its id.
// A loop in the beat comes as one hit per step (offset); listened to on its own, it plays through.
// key: the track, so a new hit cuts off its previous one; also the channel it goes through.
// Without knobs (hearing a sound in the browser) it goes at full volume, in the middle.
export function playHit(ctx: BaseAudioContext, time: number, hit: Hit) {
  const out = hit.volume === undefined ? mixerOf(ctx).master : channel(ctx, hit.key, hit.volume, hit.pan ?? 0)
  const sample = getSample(hit.sound)
  if (sample && hit.offset !== undefined) playLoop(ctx, out, sample, loopBpm(hit.sound)!, time, hit.offset, hit.seconds, hit.velocity)
  else if (sample) playSample(ctx, out, hit.key, sample, time, hit.velocity)
  else if (isMelodic(hit.sound)) playInstrument(ctx, out, hit.sound, time, hit.velocity, hit.pitch, hit.seconds)
  else playSound(ctx, out, hit.sound, time, hit.velocity)
}
