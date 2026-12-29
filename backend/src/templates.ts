import { HARMONIES } from './harmonies.js'

// Styles a new room can start from. Each one brings a tempo and a basic beat: the drums are here,
// bass, chords and melody in harmonies.ts.
// A step is a sixteenth note; notes lists the steps (counted from 0) that are set.
// A track shorter than 16 steps loops on its own (polymeter): it lands on the one again later.
// Melodic sounds play notes of any pitch; drums always sit on one pitch.
export const MELODIC_SOUNDS = ['synthbass', 'rumble', 'sub', 'piano', 'epiano', 'organ', 'guitar', 'cleanguitar', 'bell', 'lead', 'pad', 'rave', 'acid'] as const
export const STOCK_SOUNDS = ['kick', 'hardkick', 'snare', 'clap', 'hat', 'openhat', 'rim', 'bass', ...MELODIC_SOUNDS] as const
export type Sound = typeof STOCK_SOUNDS[number]
// A note of a melodic track: which step, which pitch (MIDI, 60 = middle C) and how many steps long.
export type MelodicNote = [start: number, pitch: number, length: number]
// notes: a plain number is a drum hit on that step. volume: the channel's knob, 80 if missing.
export type TemplateTrack = { name: string; sound: Sound; steps: number; notes: (number | MelodicNote)[]; volume?: number }
export type Template = { id: string; name: string; bpm: number; tracks: TemplateTrack[] }

const EIGHTHS = [0, 2, 4, 6, 8, 10, 12, 14]
const SIXTEENTHS = [...Array(16).keys()]
const BACKBEAT = [4, 12]
const BEATS = [0, 4, 8, 12]
const OFFBEATS = [2, 6, 10, 14]

const drum = (name: string, sound: Sound, notes: number[], volume = 80, steps = 16): TemplateTrack => ({ name, sound, steps, notes, volume })

export const TEMPLATES: Template[] = [
  {
    id: 'empty', name: 'Leer', bpm: 100,
    tracks: [
      drum('Kick', 'kick', []),
      drum('Snare', 'snare', []),
      drum('Hi-Hat', 'hat', []),
    ],
  },
  {
    id: 'hiphop', name: 'Hip-Hop', bpm: 88,
    tracks: [
      drum('Kick', 'kick', [0, 7, 10, 16, 23, 25, 26], 95, 32),
      drum('Snare', 'snare', BACKBEAT, 90),
      drum('Hi-Hat', 'hat', EIGHTHS),
      drum('Open Hat', 'openhat', [14], 60),
      ...HARMONIES.hiphop,
    ],
  },
  {
    id: 'trap', name: 'Trap', bpm: 140,
    tracks: [
      drum('Kick', 'kick', [0, 7, 10]),
      drum('Clap', 'clap', [8], 100),
      drum('Hi-Hat', 'hat', [0, 2, 4, 5, 6, 8, 10, 11, 12, 14, 16, 18, 20, 21, 22, 23, 24, 26, 28, 29, 30, 31], 75, 32),
      ...HARMONIES.trap,
    ],
  },
  {
    // One drop: nothing on the one, kick and rim together on two and four.
    id: 'reggae', name: 'Reggae', bpm: 74,
    tracks: [
      drum('Kick', 'kick', BACKBEAT, 95),
      drum('Rim', 'rim', BACKBEAT, 100),
      drum('Hi-Hat', 'hat', [0, 2, 3, 4, 6, 8, 10, 11, 12, 14], 70),
      drum('Open Hat', 'openhat', [30], 55, 32),
      ...HARMONIES.reggae,
    ],
  },
  {
    // Dembow: a straight kick, the snare runs three-three-two against it.
    id: 'reggaeton', name: 'Reggaeton', bpm: 94,
    tracks: [
      drum('Kick', 'kick', BEATS, 95),
      drum('Snare', 'snare', [3, 6, 11, 14], 85),
      drum('Hi-Hat', 'hat', EIGHTHS, 60),
      drum('Perc', 'rim', [3, 6, 11, 14], 80),
      ...HARMONIES.reggaeton,
    ],
  },
  {
    id: 'rnb', name: 'R&B', bpm: 72,
    tracks: [
      drum('Kick', 'kick', [0, 7, 10], 90),
      drum('Clap', 'clap', BACKBEAT, 90),
      drum('Hi-Hat', 'hat', [0, 2, 3, 4, 6, 8, 10, 11, 12, 14, 15], 60),
      drum('Perc', 'rim', [7, 14], 60),
      ...HARMONIES.rnb,
    ],
  },
  {
    id: 'pop', name: 'Pop', bpm: 118,
    tracks: [
      drum('Kick', 'kick', BEATS),
      drum('Snare', 'snare', BACKBEAT, 70),
      drum('Clap', 'clap', BACKBEAT, 90),
      drum('Open Hat', 'openhat', OFFBEATS, 65),
      ...HARMONIES.pop,
    ],
  },
  {
    id: 'rock', name: 'Rock', bpm: 128,
    tracks: [
      drum('Kick', 'kick', [0, 3, 6, 10], 100),
      drum('Snare', 'snare', BACKBEAT, 100),
      drum('Open Hat', 'openhat', BEATS, 80),
      ...HARMONIES.rock,
    ],
  },
  {
    id: 'house', name: 'House', bpm: 124,
    tracks: [
      drum('Kick', 'kick', BEATS),
      drum('Clap', 'clap', BACKBEAT),
      drum('Open Hat', 'openhat', OFFBEATS),
      drum('Perc', 'rim', [2, 5, 9], 80, 12),
      ...HARMONIES.house,
    ],
  },
  {
    // Jersey club: five kicks a bar, four-four-three-three-two steps apart.
    id: 'club', name: 'Club-Mixtape', bpm: 138,
    tracks: [
      drum('Kick', 'kick', [0, 4, 8, 11, 14], 95),
      drum('Clap', 'clap', BACKBEAT, 100),
      drum('Hi-Hat', 'hat', OFFBEATS),
      drum('Perc', 'rim', [6, 7, 15], 75),
      ...HARMONIES.club,
    ],
  },
  {
    id: 'acid', name: 'Acid', bpm: 132,
    tracks: [
      drum('Kick', 'hardkick', BEATS),
      drum('Clap', 'clap', BACKBEAT, 90),
      drum('Hi-Hat', 'hat', SIXTEENTHS, 60),
      drum('Open Hat', 'openhat', OFFBEATS),
      ...HARMONIES.acid,
    ],
  },
  {
    // Tempo and key of the hard styles follow the Beatport top 100 of December 2026: hard techno sits at
    // 157 BPM in the middle and is mostly in minor, trance at 140.
    // Bounce: kick on every beat, the bass (harmonies.ts) jumps in between.
    id: 'bounce', name: 'Bounce', bpm: 155,
    tracks: [
      drum('Kick', 'hardkick', BEATS),
      drum('Clap', 'clap', BACKBEAT, 100),
      drum('Open Hat', 'openhat', OFFBEATS),
      drum('Perc', 'rim', [0, 3, 7], 80, 12),
      ...HARMONIES.bounce,
    ],
  },
  {
    id: 'trance', name: 'Trance', bpm: 140,
    tracks: [
      drum('Kick', 'hardkick', BEATS),
      drum('Clap', 'clap', BACKBEAT, 100),
      drum('Hi-Hat', 'hat', EIGHTHS, 60),
      drum('Open Hat', 'openhat', OFFBEATS),
      ...HARMONIES.trance,
    ],
  },
  {
    // Fast and driven by percussion that runs against the kick.
    id: 'schranz', name: 'Schranz', bpm: 158,
    tracks: [
      drum('Kick', 'hardkick', BEATS),
      drum('Clap', 'clap', [4, 7, 12, 15], 100),
      drum('Hi-Hat', 'hat', SIXTEENTHS),
      drum('Open Hat', 'openhat', OFFBEATS),
      drum('Perc', 'rim', [1, 3, 6, 9, 10], 80, 12),
      ...HARMONIES.schranz,
    ],
  },
]

export function findTemplate(id: string) {
  return TEMPLATES.find(template => template.id === id)
}
