import { decode, loadSample, remember } from '~/audio/samples'
import type { UploadedSound } from '~/types/room'

// What a track can sound like: the stock drums (see audio/drumSynth.ts and backend/src/templates.ts)
// a recorded one (see utils/sampleSounds.ts), or a sound someone uploaded to the room.
export const STOCK_SOUNDS = [
  { id: 'kick', name: 'Kick' },
  { id: 'hardkick', name: 'Hard Kick' },
  { id: 'snare', name: 'Snare' },
  { id: 'clap', name: 'Clap' },
  { id: 'hat', name: 'Hi-Hat' },
  { id: 'openhat', name: 'Open Hat' },
  { id: 'rim', name: 'Rimshot' },
  { id: 'bass', name: '808 Bass' },
  { id: 'synthbass', name: 'Synth-Bass', melodic: true },
  { id: 'rumble', name: 'Rumble-Bass', melodic: true },
  { id: 'sub', name: '808 Sub', melodic: true },
  { id: 'piano', name: 'Piano', melodic: true },
  { id: 'epiano', name: 'E-Piano', melodic: true },
  { id: 'organ', name: 'Orgel', melodic: true },
  { id: 'guitar', name: 'E-Gitarre', melodic: true },
  { id: 'cleanguitar', name: 'Gitarre clean', melodic: true },
  { id: 'bell', name: 'Glocke', melodic: true },
  { id: 'lead', name: 'Synth Lead', melodic: true },
  { id: 'pad', name: 'Synth Pad', melodic: true },
  { id: 'rave', name: 'Rave-Synth', melodic: true },
  { id: 'acid', name: 'Acid-Synth', melodic: true },
]

// MIDI pitch 60 is middle C (C4). Drums always play on it; melodic sounds play any pitch.
export const DEFAULT_PITCH = 60

const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'H']

// German note names, as on a piano at school: 60 = C4, 61 = C♯4, … 71 = H4.
export function noteName(pitch: number) {
  return `${NOTE_NAMES[pitch % 12]}${Math.floor(pitch / 12) - 1}`
}

export function isBlackKey(pitch: number) {
  return NOTE_NAMES[pitch % 12]!.includes('♯')
}

export function isMelodic(sound: string) {
  return STOCK_SOUNDS.some(stock => stock.id === sound && stock.melodic)
}

// Loads those of the sounds that are recordings and come with the app. Each is fetched only once.
export function loadSampleSounds(ids: string[]) {
  const base = useRuntimeConfig().public.apiBase
  return Promise.all(ids.filter(sampleSound).map(id => loadSample(id, `${base}/api/samples/${id}`)))
}

// 50 MB is the most Supabase takes per file. The length is about memory: every person in the room
// keeps every sound decoded, about 23 MB per minute.
const MAX_SIZE = 50 * 1024 * 1024
const MAX_SECONDS = 180

function minutes(seconds: number) {
  const s = Math.round(seconds)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export function useSounds() {
  const { room, sounds, addSound } = useRoom()
  const api = $fetch.create({ baseURL: `${useRuntimeConfig().public.apiBase}/api`, credentials: 'include' })

  function soundName(id: string) {
    return STOCK_SOUNDS.find(sound => sound.id === id)?.name ?? sampleSound(id)?.name ?? sounds.value.find(sound => sound.id === id)?.name ?? 'Sound'
  }

  // Checked here first, with messages that say what to do: the server only checks size and type.
  // The decoded sound is kept, so it is ready to play without loading it again.
  async function upload(file: File): Promise<UploadedSound> {
    if (file.size > MAX_SIZE) throw new Error('Die Datei ist größer als 50 MB. Kürze den Sound oder speichere ihn als MP3.')
    let buffer: AudioBuffer
    try {
      buffer = await decode(await file.arrayBuffer())
    }
    catch {
      throw new Error('Diese Datei kann der Browser nicht abspielen. Versuch es mit WAV, MP3, OGG oder M4A.')
    }
    if (buffer.duration > MAX_SECONDS) throw new Error(`Der Sound ist ${minutes(buffer.duration)} min lang, erlaubt sind 3 min. Kürze ihn und lade ihn noch mal hoch.`)
    // The id is chosen here, so the sound is ready before the room hears of it and nobody loads it twice.
    const id = crypto.randomUUID()
    remember(id, buffer)
    const form = new FormData()
    form.append('id', id)
    form.append('file', file)
    try {
      const sound = await api<UploadedSound>(`/rooms/${room.value!.id}/sounds`, { method: 'POST', body: form })
      addSound(sound)
      return sound
    }
    catch (error) {
      const status = (error as { statusCode?: number }).statusCode
      if (status === 415) throw new Error('Der Server nimmt nur Audiodateien an. Speichere den Sound als WAV oder MP3.')
      if (status === 413) throw new Error('Die Datei ist größer als 50 MB. Kürze den Sound oder speichere ihn als MP3.')
      throw new Error('Hochladen hat nicht geklappt. Prüf deine Verbindung und versuch es noch mal.')
    }
  }

  return { sounds, soundName, upload }
}
