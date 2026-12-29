// Uploaded sounds as audio buffers, ready to play. They are fetched and decoded in the background
// as soon as the room knows them, not on the first play: a sound that is still loading stays silent.
// Decoding runs in an offline audio context, which the browser allows without a click;
// an AudioBuffer can be played in any context afterwards.
const SAMPLE_RATE = 48000
// Cutting off the previous hit of the same track: a short fade instead of a hard stop, which would click.
const CHOKE_FADE = 0.01

export type SampleStatus = 'loading' | 'ready' | 'failed'

let decoder: OfflineAudioContext | undefined
const buffers = new Map<string, AudioBuffer>()
// Reactive, so the sound picker can show what is still loading.
export const sampleStatus = reactive(new Map<string, SampleStatus>())
// What sounds right now, per audio context: an export must not cut off what is being played.
type Sounding = Map<string, { source: AudioBufferSourceNode; gain: GainNode }>
const soundingIn = new WeakMap<BaseAudioContext, Sounding>()

export function decode(data: ArrayBuffer) {
  decoder ??= new OfflineAudioContext(2, 1, SAMPLE_RATE)
  return decoder.decodeAudioData(data)
}

// A sound that was just uploaded is already decoded: no need to fetch it again.
export function remember(id: string, buffer: AudioBuffer) {
  buffers.set(id, buffer)
  sampleStatus.set(id, 'ready')
}

export async function loadSample(id: string, url: string) {
  if (sampleStatus.has(id)) return
  sampleStatus.set(id, 'loading')
  try {
    const response = await fetch(url, { credentials: 'include' })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    remember(id, await decode(await response.arrayBuffer()))
  }
  catch (error) {
    console.error('Loading a sound failed:', error)
    sampleStatus.set(id, 'failed')
  }
}

export function getSample(id: string) {
  return buffers.get(id)
}

// key: one sample at a time per key (the track), like a drum machine: a long sample does not pile up.
export function playSample(ctx: BaseAudioContext, out: AudioNode, key: string, buffer: AudioBuffer, time: number, velocity: number) {
  const sounding: Sounding = soundingIn.get(ctx) ?? new Map()
  soundingIn.set(ctx, sounding)
  const previous = sounding.get(key)
  if (previous) {
    previous.gain.gain.setTargetAtTime(0, time, CHOKE_FADE / 3)
    previous.source.stop(time + CHOKE_FADE)
  }
  const source = ctx.createBufferSource()
  source.buffer = buffer
  const gain = ctx.createGain()
  gain.gain.value = velocity / 127
  source.connect(gain).connect(out)
  source.start(time)
  const entry = { source, gain }
  sounding.set(key, entry)
  source.onended = () => {
    gain.disconnect()
    if (sounding.get(key) === entry) sounding.delete(key)
  }
}

// On stop: samples can be up to 3 min long and would otherwise ring on.
export function stopSamples(ctx: BaseAudioContext) {
  for (const { source } of soundingIn.get(ctx)?.values() ?? []) source.stop()
  soundingIn.delete(ctx)
}
