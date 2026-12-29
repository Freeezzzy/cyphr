import { HARMONIES } from './harmonies.js'

// Styles a new room can start from. Each one brings a tempo and a basic beat: the drums are here,
// bass, chords and melody in harmonies.ts.
// A step is a sixteenth note; notes lists the steps (counted from 0) that are set.
// A track shorter than 16 steps loops on its own (polymeter): it lands on the one again later.
// Melodic sounds play notes of any pitch; drums always sit on one pitch.
export const MELODIC_SOUNDS = ['synthbass', 'rumble', 'piano', 'lead', 'pad', 'rave', 'acid'] as const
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

export const TEMPLATES: Template[] = [
  {
    id: 'empty',
    name: 'Leer',
    bpm: 100,
    tracks: [
      { name: 'Kick', sound: 'kick', steps: 16, notes: [] },
      { name: 'Snare', sound: 'snare', steps: 16, notes: [] },
      { name: 'Hi-Hat', sound: 'hat', steps: 16, notes: [] },
    ],
  },
  {
    id: 'hiphop',
    name: 'Hip-Hop',
    bpm: 90,
    tracks: [
      { name: 'Kick', sound: 'kick', steps: 16, notes: [0, 7, 10] },
      { name: 'Snare', sound: 'snare', steps: 16, notes: BACKBEAT },
      { name: 'Hi-Hat', sound: 'hat', steps: 16, notes: EIGHTHS },
      { name: 'Open Hat', sound: 'openhat', steps: 16, notes: [14] },
      ...HARMONIES.hiphop,
    ],
  },
  {
    id: 'trap',
    name: 'Trap',
    bpm: 140,
    tracks: [
      { name: 'Kick', sound: 'kick', steps: 16, notes: [0, 10] },
      { name: 'Clap', sound: 'clap', steps: 16, notes: [8] },
      { name: 'Hi-Hat', sound: 'hat', steps: 16, notes: SIXTEENTHS },
      ...HARMONIES.trap,
    ],
  },
  {
    id: 'reggae',
    name: 'Reggae',
    bpm: 76,
    tracks: [
      { name: 'Kick', sound: 'kick', steps: 16, notes: [8] },
      { name: 'Rim', sound: 'rim', steps: 16, notes: [8] },
      { name: 'Hi-Hat', sound: 'hat', steps: 16, notes: EIGHTHS },
      { name: 'Open Hat', sound: 'openhat', steps: 16, notes: [6, 14] },
      ...HARMONIES.reggae,
    ],
  },
  {
    id: 'pop',
    name: 'Pop',
    bpm: 110,
    tracks: [
      { name: 'Kick', sound: 'kick', steps: 16, notes: [0, 6, 8] },
      { name: 'Clap', sound: 'clap', steps: 16, notes: BACKBEAT },
      { name: 'Hi-Hat', sound: 'hat', steps: 16, notes: EIGHTHS },
      { name: 'Open Hat', sound: 'openhat', steps: 16, notes: [14] },
      ...HARMONIES.pop,
    ],
  },
  {
    id: 'rock',
    name: 'Rock',
    bpm: 120,
    tracks: [
      { name: 'Kick', sound: 'kick', steps: 16, notes: [0, 8, 10] },
      { name: 'Snare', sound: 'snare', steps: 16, notes: BACKBEAT },
      { name: 'Hi-Hat', sound: 'hat', steps: 16, notes: EIGHTHS },
      ...HARMONIES.rock,
    ],
  },
  {
    id: 'house',
    name: 'House',
    bpm: 124,
    tracks: [
      { name: 'Kick', sound: 'kick', steps: 16, notes: BEATS },
      { name: 'Clap', sound: 'clap', steps: 16, notes: BACKBEAT },
      { name: 'Open Hat', sound: 'openhat', steps: 16, notes: OFFBEATS },
      { name: 'Perc', sound: 'rim', steps: 12, notes: [2, 5, 9] },
      ...HARMONIES.house,
    ],
  },
  {
    // Tempo and key of the hard styles follow the Beatport top 100 of December 2026: hard techno sits at
    // 157 BPM in the middle and is mostly in minor, trance at 140.
    // Bounce: kick on every beat, the bass (harmonies.ts) jumps in between.
    id: 'bounce',
    name: 'Bounce',
    bpm: 155,
    tracks: [
      { name: 'Kick', sound: 'hardkick', steps: 16, notes: BEATS },
      { name: 'Clap', sound: 'clap', steps: 16, notes: BACKBEAT, volume: 100 },
      { name: 'Open Hat', sound: 'openhat', steps: 16, notes: OFFBEATS },
      { name: 'Perc', sound: 'rim', steps: 12, notes: [0, 3, 7] },
      ...HARMONIES.bounce,
    ],
  },
  {
    id: 'trance',
    name: 'Trance',
    bpm: 140,
    tracks: [
      { name: 'Kick', sound: 'hardkick', steps: 16, notes: BEATS },
      { name: 'Clap', sound: 'clap', steps: 16, notes: BACKBEAT, volume: 100 },
      { name: 'Hi-Hat', sound: 'hat', steps: 16, notes: SIXTEENTHS },
      { name: 'Open Hat', sound: 'openhat', steps: 16, notes: OFFBEATS },
      ...HARMONIES.trance,
    ],
  },
  {
    // Fast and driven by percussion that runs against the kick.
    id: 'schranz',
    name: 'Schranz',
    bpm: 158,
    tracks: [
      { name: 'Kick', sound: 'hardkick', steps: 16, notes: BEATS },
      { name: 'Clap', sound: 'clap', steps: 16, notes: [4, 7, 12, 15], volume: 100 },
      { name: 'Hi-Hat', sound: 'hat', steps: 16, notes: SIXTEENTHS },
      { name: 'Open Hat', sound: 'openhat', steps: 16, notes: OFFBEATS },
      { name: 'Perc', sound: 'rim', steps: 12, notes: [1, 3, 6, 9, 10] },
      ...HARMONIES.schranz,
    ],
  },
]

export function findTemplate(id: string) {
  return TEMPLATES.find(template => template.id === id)
}
