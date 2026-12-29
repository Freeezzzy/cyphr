// Distortion, as on the channel of a hard techno track: everything a track plays goes through one
// overdriven stage (louder in, squashed at the top), then a low-pass filter takes off the fizz.
// One per output and setting, not one per note: finished notes would leave theirs behind.
const drives = new WeakMap<AudioNode, Map<string, AudioNode>>()

// amount: how hard it is driven. level: how loud it comes out. cutoff: the filter behind it, in Hz.
export function drive(ctx: BaseAudioContext, out: AudioNode, amount: number, level: number, cutoff: number) {
  const known = drives.get(out) ?? new Map<string, AudioNode>()
  drives.set(out, known)
  const key = `${amount}:${level}:${cutoff}`
  let input = known.get(key)
  if (!input) {
    const shaper = ctx.createWaveShaper()
    shaper.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh(amount * (i / 512 - 1)))
    shaper.oversample = '2x'
    const filter = ctx.createBiquadFilter()
    filter.frequency.value = cutoff
    const gain = ctx.createGain()
    gain.gain.value = level
    shaper.connect(filter).connect(gain).connect(out)
    known.set(key, shaper)
    input = shaper
  }
  return input
}
