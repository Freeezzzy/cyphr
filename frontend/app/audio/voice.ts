// What every melodic sound is built from: the pitch as a frequency, a volume that rises and falls,
// and sawtooth oscillators through a filter.
export function frequency(pitch: number) {
  return 440 * 2 ** ((pitch - 69) / 12)
}

// A gain that rises in attack seconds, holds until release starts, then falls to silence.
export function envelope(ctx: BaseAudioContext, out: AudioNode, time: number, peak: number, attack: number, hold: number, release: number) {
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0, time)
  gain.gain.linearRampToValueAtTime(peak, time + attack)
  gain.gain.setValueAtTime(peak, time + attack + hold)
  gain.gain.linearRampToValueAtTime(0, time + attack + hold + release)
  gain.connect(out)
  return { gain, end: time + attack + hold + release }
}

// Detuned sawtooth oscillators through a low-pass filter: the classic synth sound.
export function saws(ctx: BaseAudioContext, out: AudioNode, time: number, end: number, pitch: number, detunes: number[], cutoff: number) {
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
