import { type Hit, playHit } from './mixer'

// Computes the sound of a beat instead of playing it: an offline audio context runs the same
// sounds and the same mixer as fast as the computer can, without anything being heard.
export const SAMPLE_RATE = 44100
// How long the last notes may ring on after the end, and how much of that is a fade-out.
const TAIL = 3
const FADE = 0.5
// Below this (−66 dB) counts as silence; it is cut off at the end.
const SILENCE = 0.0005
// 16 bits and MP3 cannot go beyond 1; a little room below it, because MP3 changes the peaks slightly.
const PEAK = 0.97

// The hits are handed over a few seconds at a time: with thousands of them waiting from the start,
// a long song would take minutes to compute.
const PORTION = 2
const AHEAD = 0.1

export type TimedHit = { time: number; hit: Hit }
// Left and right, as numbers from -1 to 1.
export type Sound = [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>]

// hits: in the order they sound.
export async function render(hits: TimedHit[], seconds: number): Promise<Sound> {
  const ctx = new OfflineAudioContext(2, Math.ceil((seconds + TAIL) * SAMPLE_RATE), SAMPLE_RATE)
  let next = 0
  const book = (until: number) => {
    for (; next < hits.length && hits[next]!.time < until; next++) playHit(ctx, hits[next]!.time, hits[next]!.hit)
  }
  // Not every browser can pause the computing; there it gets everything at once.
  const portions = 'suspend' in OfflineAudioContext.prototype
  book(portions ? PORTION + AHEAD : Infinity)
  if (portions) {
    for (let at = PORTION; at < seconds; at += PORTION) {
      ctx.suspend(at).then(() => {
        book(at + PORTION + AHEAD)
        ctx.resume()
      })
    }
  }
  const buffer = await ctx.startRendering()
  return finish([buffer.getChannelData(0), buffer.getChannelData(1)], Math.round(seconds * SAMPLE_RATE))
}

// Fades out the tail, cuts off the silence behind the end (never the beat itself), and turns the
// whole thing down if it is too loud anywhere.
function finish(sound: Sound, music: number): Sound {
  const length = sound[0].length
  const fade = FADE * SAMPLE_RATE
  let end = music
  let peak = 0
  for (const side of sound) {
    for (let i = 0; i < length; i++) {
      if (i > length - fade) side[i]! *= (length - i) / fade
      const level = Math.abs(side[i]!)
      if (level > peak) peak = level
      if (level > SILENCE && i >= end) end = i + 1
    }
  }
  if (peak > PEAK) for (const side of sound) for (let i = 0; i < end; i++) side[i]! *= PEAK / peak
  return [sound[0].subarray(0, end), sound[1].subarray(0, end)]
}
