import type { Template, TemplateTrack } from './templates.js'

// The beats a new room can start from. Their sounds are recordings in private storage (see samples.ts):
// drum hits set in the grid, and finished loops four bars long. How they were made: see docs/Tagebuch.md.
const BEATS = [0, 4, 8, 12]
const BACKBEAT = [4, 12]
const EIGHTHS = [0, 2, 4, 6, 8, 10, 12, 14]
const OFFBEATS = [2, 6, 10, 14]
const BETWEEN = [1, 3, 5, 7, 9, 11, 13, 15]
const NO_OFFBEATS = [0, 1, 3, 4, 5, 7, 8, 9, 11, 12, 13, 15]
// Four bars of straight kicks with one more just before the end.
const PUSHED = [0, 4, 8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 62]

const drum = (name: string, sound: string, notes: number[], volume: number, steps = 16): TemplateTrack => ({ name, sound, steps, notes, volume })
const loop = (name: string, sound: string, volume: number): TemplateTrack => ({ name, sound, steps: 64, notes: [0], volume })

export const PRESETS: Template[] = [
  {
    id: 'hiphop', name: 'Hip-Hop', bpm: 90,
    tracks: [
      loop('Melodie', 'hiphop-melodie', 60),
      loop('Drums', 'hiphop-drums', 73),
    ],
  },
  {
    id: 'trap', name: 'Trap', bpm: 140,
    tracks: [
      loop('Melodie', 'trap-melodie', 65),
      loop('Drums', 'trap-drums', 70),
    ],
  },
  {
    id: 'trap2', name: 'Trap 2', bpm: 138,
    tracks: [
      loop('Melodie', 'trap2-melodie', 72),
      loop('Drums', 'trap2-drums', 79),
    ],
  },
  {
    id: 'rnb', name: 'R&B', bpm: 83,
    tracks: [
      loop('Melodie', 'rnb-melodie', 70),
      loop('Drums', 'rnb-drums', 67),
    ],
  },
  {
    id: 'reggae', name: 'Reggae', bpm: 78,
    tracks: [
      loop('Drums', 'reggae-drums', 73),
      loop('Percussion', 'reggae-percussion', 44),
      loop('Bass', 'reggae-bass', 63),
      loop('Gitarre', 'reggae-gitarre', 69),
      loop('Orgel', 'reggae-orgel', 53),
      loop('Bläser', 'reggae-blaeser', 29),
    ],
  },
  {
    id: 'reggaeton', name: 'Reggaeton', bpm: 95,
    tracks: [
      loop('Melodie', 'reggaeton-melodie', 67),
      loop('Drums', 'reggaeton-drums', 61),
    ],
  },
  {
    id: 'pop', name: 'Pop', bpm: 110,
    tracks: [
      drum('Kick', 'rock-kick', [0, 8, 10, 16, 23, 24], 68, 32),
      drum('Snare', 'rock-snare', BACKBEAT, 53),
      drum('Hi-Hat', 'rock-hihat', EIGHTHS, 33),
      loop('Gitarre', 'pop-gitarre', 83),
    ],
  },
  {
    id: 'pop2', name: 'Pop 2', bpm: 100,
    tracks: [
      loop('Melodie', 'pop2-melodie', 76),
      loop('Drums', 'pop2-drums', 60),
    ],
  },
  {
    id: 'pop3', name: 'Pop 3', bpm: 100,
    tracks: [
      loop('Melodie', 'pop3-melodie', 61),
      loop('Drums', 'pop3-drums', 56),
    ],
  },
  {
    id: 'rock', name: 'Rock', bpm: 150,
    tracks: [
      drum('Kick', 'rock-kick', [0, 8, 10, 16, 22, 24, 26, 32, 40, 42, 48, 54, 56, 58], 80, 64),
      drum('Snare', 'rock-snare', [4, 12, 20, 28, 36, 44, 52, 60, 61, 62, 63], 67, 64),
      drum('Hi-Hat', 'rock-hihat', [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40, 42, 44, 46, 48, 50, 52, 54, 56, 58], 27, 64),
      drum('Crash', 'rock-crash', [0], 57, 64),
      loop('Gitarren', 'rock-gitarren', 61),
    ],
  },
  {
    id: 'house', name: 'House', bpm: 128,
    tracks: [
      loop('Melodie', 'house-melodie', 53),
      loop('Drums', 'house-drums', 66),
    ],
  },
  {
    id: 'trance', name: 'Trance', bpm: 150,
    tracks: [
      drum('Kick', 'trance-kick', BEATS, 56),
      drum('Clap', 'trance-clap', BACKBEAT, 37),
      drum('Hi-Hat', 'trance-hihat', NO_OFFBEATS, 21),
      drum('Open Hat', 'trance-openhat', OFFBEATS, 30),
      loop('Bass', 'trance-bass', 39),
      loop('Arp', 'trance-arp', 61),
      loop('Akkorde', 'trance-akkorde', 48),
    ],
  },
  {
    id: 'trance2', name: 'Trance 2', bpm: 150,
    tracks: [
      drum('Kick', 'trance2-kick', BEATS, 57),
      drum('Clap', 'trance-clap', BACKBEAT, 40),
      drum('Hi-Hat', 'trance-hihat', NO_OFFBEATS, 21),
      drum('Open Hat', 'trance-openhat', OFFBEATS, 33),
      loop('Bass', 'trance2-bass', 42),
      loop('Arp', 'trance2-arp', 60),
    ],
  },
  {
    id: 'bounce', name: 'Bounce', bpm: 153,
    tracks: [
      drum('Kick', 'bounce-kick', PUSHED, 55, 64),
      drum('Clap', 'bounce-clap', BACKBEAT, 35),
      drum('Hi-Hat', 'bounce-hihat', BETWEEN, 16),
      drum('Open Hat', 'bounce-openhat', OFFBEATS, 29),
      loop('Bass', 'bounce-bass', 50),
      loop('Rumble', 'bounce-rumble', 48),
      loop('Lead', 'bounce-lead', 54),
    ],
  },
  {
    id: 'schranz', name: 'Schranz', bpm: 156,
    tracks: [
      drum('Kick', 'schranz-kick', BEATS, 56),
      drum('Clap', 'schranz-clap', BACKBEAT, 27),
      drum('Hi-Hat', 'schranz-hihat', BETWEEN, 16),
      drum('Open Hat', 'schranz-openhat', OFFBEATS, 27),
      loop('Bass', 'schranz-bass', 41),
      loop('Rumble', 'schranz-rumble', 30),
      loop('Percussion', 'schranz-percussion', 27),
      loop('Arp', 'schranz-arp', 44),
      loop('Akkorde', 'schranz-akkorde', 41),
    ],
  },
  {
    id: 'hardgroove', name: 'Hardgroove', bpm: 140,
    tracks: [
      drum('Kick', 'hardgroove-kick', BEATS, 57),
      drum('Clap', 'hardgroove-clap', BACKBEAT, 27),
      loop('Hi-Hats', 'hardgroove-hihats', 28),
      loop('Bass', 'hardgroove-bass', 40),
      loop('Percussion 1', 'hardgroove-perc1', 56),
      loop('Percussion 2', 'hardgroove-perc2', 59),
      loop('Stabs', 'hardgroove-stabs', 51),
      loop('Vocal', 'hardgroove-vocal', 28),
    ],
  },
  {
    id: 'acid', name: 'Acid', bpm: 150,
    tracks: [
      drum('Kick', 'acid-kick', PUSHED, 53, 64),
      drum('Clap', 'acid-clap', BACKBEAT, 36),
      drum('Hi-Hat', 'acid-hihat', BETWEEN, 17),
      drum('Open Hat', 'acid-openhat', OFFBEATS, 30),
      loop('Bass', 'acid-bass', 36),
      loop('Acid', 'acid-303', 54),
      loop('Pad', 'acid-pad', 53),
    ],
  },
]
