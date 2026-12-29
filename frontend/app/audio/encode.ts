import { SAMPLE_RATE, type Sound } from './render'

// WAV: a short header that says how to read the numbers, then the numbers themselves (16 bits,
// left and right in turns). Nothing is lost, so the file is large: about 10 MB per minute.
export function encodeWav([left, right]: Sound) {
  const HEADER = 44
  const bytes = left.length * 4
  const view = new DataView(new ArrayBuffer(HEADER + bytes))
  const text = (at: number, value: string) => [...value].forEach((char, i) => view.setUint8(at + i, char.charCodeAt(0)))
  text(0, 'RIFF')
  view.setUint32(4, HEADER - 8 + bytes, true)
  text(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // plain numbers, not compressed
  view.setUint16(22, 2, true) // stereo
  view.setUint32(24, SAMPLE_RATE, true)
  view.setUint32(28, SAMPLE_RATE * 4, true)
  view.setUint16(32, 4, true) // bytes per moment, both sides
  view.setUint16(34, 16, true)
  text(36, 'data')
  view.setUint32(40, bytes, true)
  for (let i = 0; i < left.length; i++) {
    view.setInt16(HEADER + i * 4, left[i]! * 0x7FFF, true)
    view.setInt16(HEADER + i * 4 + 2, right[i]! * 0x7FFF, true)
  }
  return new Blob([view], { type: 'audio/wav' })
}

// MP3: browsers can only play it, so the LAME encoder comes along as a package, loaded on first use.
// Second by second with a break in between, so the page does not freeze.
export async function encodeMp3([left, right]: Sound) {
  const { createMp3Encoder } = await import('wasm-media-encoders')
  const encoder = await createMp3Encoder()
  encoder.configure({ sampleRate: SAMPLE_RATE, channels: 2, bitrate: 192 })
  const parts: BlobPart[] = []
  for (let i = 0; i < left.length; i += SAMPLE_RATE) {
    // slice: the encoder reuses its memory for the next part.
    parts.push(encoder.encode([left.subarray(i, i + SAMPLE_RATE), right.subarray(i, i + SAMPLE_RATE)]).slice())
    await new Promise(resolve => setTimeout(resolve))
  }
  parts.push(encoder.finalize().slice())
  return new Blob(parts, { type: 'audio/mpeg' })
}
