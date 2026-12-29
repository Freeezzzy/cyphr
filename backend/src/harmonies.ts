import type { MelodicNote, TemplateTrack } from './templates.js'

// The bass line, chords and melody of each style, four bars long (64 steps), in one key per style.
// Pitches are MIDI numbers: 60 = middle C. All of them are typical for the genre, not taken from a song.
const BAR = 16
const STEPS = 4 * BAR

// Plays the same rhythm in every bar, each bar on its own chord.
// A hit is [step, length] for the whole chord, or [step, length, which] for one note of it.
type Hit = [start: number, length: number, which?: number]
function play(rhythm: Hit[], chords: number[][]): MelodicNote[] {
  return chords.flatMap((chord, bar) => rhythm.flatMap(([start, length, which]) =>
    (which === undefined ? chord : [chord[which]!]).map((pitch): MelodicNote => [bar * BAR + start, pitch, length])))
}

const track = (name: string) => (sound: TemplateTrack['sound'], notes: MelodicNote[], volume: number): TemplateTrack => ({ name, sound, steps: STEPS, notes, volume })
const bass = track('Bass')
const chords = track('Akkorde')
const melody = track('Melodie')
const rumble = (notes: MelodicNote[], volume: number) => bass('rumble', notes, volume)

const EIGHTHS: Hit[] = [0, 2, 4, 6, 8, 10, 12, 14].map(start => [start, 2])

// Power chords (root, fifth, octave) by name, for the guitar riff.
const POWER = { E: [40, 47, 52], G: [43, 50, 55], A: [45, 52, 57], B: [47, 54, 59], C: [48, 55, 60], D: [50, 57, 62] }
const RIFF: [start: number, length: number, chord: keyof typeof POWER][] = [
  [0, 3, 'E'], [3, 1, 'E'], [4, 2, 'E'], [6, 2, 'G'], [8, 4, 'A'], [12, 2, 'G'], [14, 2, 'E'],
  [16, 3, 'E'], [19, 1, 'E'], [20, 2, 'E'], [22, 2, 'G'], [24, 4, 'A'], [28, 4, 'D'],
  [32, 3, 'C'], [35, 1, 'C'], [36, 4, 'C'], [40, 3, 'D'], [43, 1, 'D'], [44, 4, 'D'],
  [48, 3, 'E'], [51, 1, 'E'], [52, 4, 'E'], [56, 4, 'B'], [60, 4, 'D'],
]

export const HARMONIES = {
  // C minor: Cm, Cm, A♭, G7. A dark, sparse piano figure that falls, over a dusty electric piano.
  hiphop: [
    bass('synthbass', play([[0, 5], [7, 2], [10, 5]], [[36], [36], [32], [31]]), 85),
    chords('epiano', play([[0, 10], [10, 6]], [[48, 55, 60, 63], [48, 55, 60, 63], [44, 51, 60, 63], [43, 50, 59, 65]]), 65),
    melody('piano', [[0, 75, 3], [3, 74, 3], [6, 72, 6], [20, 67, 2], [22, 68, 2], [24, 67, 6], [32, 75, 3], [35, 74, 3], [38, 72, 6], [52, 71, 2], [54, 74, 2], [56, 71, 6]], 100),
  ],
  // F minor with the half steps above and below it: Fm, G♭, Fm, C. The 808 creeps along, a cold bell on top.
  trap: [
    bass('sub', play([[0, 6], [7, 3], [10, 6]], [[29], [30], [29], [28]]), 90),
    chords('pad', play([[0, 16]], [[53, 56, 60], [54, 58, 61], [53, 56, 60], [52, 55, 60]]), 75),
    melody('bell', [[0, 72, 3], [3, 68, 3], [6, 65, 8], [16, 73, 3], [19, 70, 3], [22, 66, 8], [32, 72, 3], [35, 68, 3], [38, 65, 8], [48, 72, 3], [51, 67, 3], [54, 64, 8]], 80),
  ],
  // A minor: Am, Am, Dm, Em. The guitar chops every offbeat (the skank), the organ bubbles around it,
  // and the bass carries the tune.
  reggae: [
    bass('sub', [[0, 3, 0], [3, 1, 0], [6, 2, 3], [8, 3, 7], [12, 2, 5], [14, 2, 3], [16, 3, 0], [19, 1, 0], [22, 2, -2], [24, 6, 0], [32, 3, 5], [35, 1, 5], [38, 2, 8], [40, 3, 12], [44, 2, 10], [46, 2, 8], [48, 3, 7], [51, 1, 7], [54, 2, 5], [56, 4, 2], [60, 4, -2]].map(([start, length, up]): MelodicNote => [start!, 33 + up!, length!]), 90),
    chords('cleanguitar', play([[2, 1], [6, 1], [10, 1], [14, 1]], [[57, 60, 64, 69], [57, 60, 64, 69], [57, 62, 65, 69], [55, 59, 64, 67]]), 100),
    track('Orgel')('organ', play([1, 3, 5, 7, 9, 11, 13, 15].map((start): Hit => [start, 1]), [[45, 52], [45, 52], [50, 57], [52, 59]]), 60),
    melody('organ', [[6, 76, 2], [8, 74, 2], [10, 72, 6], [28, 69, 2], [30, 72, 2], [38, 77, 2], [40, 76, 2], [42, 74, 6], [54, 71, 2], [56, 67, 6]], 65),
  ],
  // C minor: Cm, A♭, E♭, B♭. A driving synth bass and a guitar hook against the beat.
  pop: [
    bass('synthbass', play(EIGHTHS, [[36], [32], [39], [34]]), 80),
    chords('pad', play([[0, 16]], [[60, 63, 67], [60, 63, 68], [58, 63, 67], [58, 62, 65]]), 70),
    melody('cleanguitar', [[0, 79, 3], [3, 75, 3], [6, 72, 4], [10, 70, 2], [12, 72, 4], [16, 75, 3], [19, 72, 3], [22, 68, 4], [26, 70, 2], [28, 72, 4], [32, 79, 3], [35, 75, 3], [38, 70, 4], [42, 72, 2], [44, 75, 4], [48, 77, 3], [51, 74, 3], [54, 70, 4], [58, 72, 2], [60, 74, 4]], 100),
  ],
  // E minor: a riff of power chords, the bass doubles it an octave lower, a second guitar sings on top.
  rock: [
    bass('synthbass', RIFF.map(([start, length, chord]): MelodicNote => [start, POWER[chord][0]! - 12, length]), 85),
    chords('guitar', RIFF.flatMap(([start, length, chord]) => POWER[chord].map((pitch): MelodicNote => [start, pitch, length])), 85),
    melody('guitar', [[0, 76, 6], [6, 79, 2], [8, 81, 6], [14, 79, 2], [16, 76, 8], [26, 74, 2], [28, 71, 4], [32, 79, 4], [36, 76, 4], [40, 81, 4], [44, 78, 4], [48, 76, 8], [56, 74, 4], [60, 71, 4]], 60),
  ],
  // A minor, only minor chords: Am7, Em7, Dm7, Em7. Syncopated stabs, the bass between the kicks.
  house: [
    bass('synthbass', play([[2, 2, 0], [6, 2, 0], [10, 2, 0], [14, 2, 1]], [[33, 45], [40, 52], [38, 50], [40, 52]]), 85),
    chords('piano', play([[0, 2], [3, 2], [6, 2], [10, 2], [13, 2]], [[57, 60, 64, 67], [55, 59, 62, 64], [57, 60, 62, 65], [55, 59, 62, 64]]), 70),
    melody('lead', [[0, 72, 2], [3, 71, 2], [6, 69, 2], [10, 64, 4], [16, 71, 2], [19, 67, 2], [22, 64, 2], [26, 67, 4], [32, 69, 2], [35, 65, 2], [38, 62, 2], [42, 69, 4], [48, 71, 2], [51, 67, 2], [54, 64, 2], [58, 62, 4]], 70),
  ],
  // The hard styles. What they share: a distorted low end that leaves room for the kick, few notes,
  // hard stabs without a third, and a hook that repeats a short rhythm against the beat.
  // F minor: F, F, D♭, E♭. The bass answers every kick, the hook goes three-three-two.
  bounce: [
    rumble(play([[2, 1], [3, 1], [6, 2], [10, 1], [11, 1], [14, 2]], [[29], [29], [25], [27]]), 85),
    chords('rave', play([[3, 1], [6, 1], [11, 1], [14, 1]], [[53, 60, 65], [53, 60, 65], [49, 56, 61], [51, 58, 63]]), 60),
    melody('rave', [[0, 65, 2], [3, 65, 2], [6, 68, 2], [8, 72, 2], [11, 70, 2], [14, 68, 2], [16, 65, 2], [19, 65, 2], [22, 68, 2], [24, 73, 3], [27, 72, 3], [30, 68, 2], [32, 65, 2], [35, 65, 2], [38, 68, 2], [40, 77, 3], [43, 75, 3], [46, 73, 2], [48, 72, 3], [51, 70, 3], [54, 67, 2], [56, 70, 3], [59, 67, 3], [62, 63, 2]], 80),
  ],
  // A minor: Am, F, Dm, Em. Rolling bass, wide pads, and a hook with long notes and room to breathe.
  trance: [
    rumble(play([2, 3, 6, 7, 10, 11, 14, 15].map((start): Hit => [start, 1]), [[33], [29], [26], [28]]), 80),
    chords('pad', play([[0, 16]], [[57, 60, 64], [57, 60, 65], [57, 62, 65], [55, 59, 64]]), 85),
    melody('rave', [[0, 76, 3], [3, 72, 3], [6, 69, 6], [12, 71, 2], [14, 72, 2], [16, 72, 3], [19, 69, 3], [22, 65, 6], [28, 67, 2], [30, 69, 2], [32, 74, 3], [35, 69, 3], [38, 77, 6], [44, 76, 2], [46, 74, 2], [48, 76, 3], [51, 71, 3], [54, 67, 8]], 65),
  ],
  // F Phrygian: the dark half step from F to G♭. No chord changes, only the rumble, an acid riff and two stabs a bar.
  schranz: [
    rumble(play([1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15].map((start): Hit => [start, 1]), [[29], [29], [29], [30]]), 85),
    chords('rave', play([[3, 1], [6, 1]], [[41, 48, 53], [41, 48, 53], [41, 48, 53], [42, 49, 54]]), 65),
    melody('acid', play([[0, 1, 0], [2, 1, 0], [3, 1, 3], [5, 1, 0], [6, 2, 1], [8, 1, 0], [10, 1, 2], [11, 1, 0], [13, 1, 3], [14, 2, 1]], [[53, 54, 56, 65], [53, 54, 56, 65], [53, 54, 56, 65], [53, 54, 60, 66]]), 80),
  ],
  // A minor with a B♭ at the end: one squelching line does nearly everything, the bass only answers the kick.
  acid: [
    bass('sub', play([[2, 1], [6, 1], [10, 1], [14, 1]], [[33], [33], [33], [34]]), 80),
    chords('pad', play([[0, 16]], [[57, 60, 64], [57, 60, 64], [57, 60, 64], [58, 62, 65]]), 50),
    melody('acid', play([[0, 1, 0], [2, 1, 0], [3, 1, 2], [4, 1, 0], [6, 2, 1], [8, 1, 0], [10, 1, 2], [11, 1, 0], [12, 1, 3], [14, 2, 1]], [[45, 48, 57, 55], [45, 48, 57, 60], [45, 51, 57, 55], [46, 50, 58, 53]]), 95),
  ],
  // B minor: Bm, G, Em, F♯. The guitar plays on the snares, a bell takes the hook.
  reggaeton: [
    bass('sub', play([[0, 3], [6, 2], [8, 3], [14, 2]], [[35], [31], [28], [30]]), 90),
    chords('cleanguitar', play([[3, 2], [6, 2], [11, 2], [14, 2]], [[59, 62, 66], [59, 62, 67], [59, 64, 67], [58, 61, 66]]), 95),
    melody('bell', [[0, 78, 3], [3, 74, 3], [6, 71, 4], [12, 73, 2], [14, 74, 2], [16, 74, 3], [19, 71, 3], [22, 67, 4], [28, 71, 2], [30, 74, 2], [32, 76, 3], [35, 71, 3], [38, 67, 4], [44, 67, 2], [46, 71, 2], [48, 73, 3], [51, 70, 3], [54, 66, 8]], 75),
  ],
  // D minor: Dm, B♭, Gm, A. The bass sits on the five kicks, a short stab is chopped up like a vocal.
  club: [
    bass('sub', play([[0, 3], [4, 3], [8, 2], [11, 2], [14, 2]], [[38], [34], [31], [33]]), 85),
    chords('epiano', play([[0, 3], [3, 3], [6, 8]], [[50, 57, 60, 65], [50, 58, 62, 65], [50, 55, 58, 65], [49, 55, 57, 64]]), 75),
    melody('rave', play([[0, 1, 0], [2, 1, 0], [3, 1, 1], [6, 2, 2], [10, 1, 0], [11, 1, 1], [14, 2, 2]], [[69, 74, 77], [70, 74, 77], [70, 74, 79], [69, 73, 76]]), 65),
  ],
  // F minor: D♭maj9, Cm7, Fm9, B♭m9. Rich, soft chords, a slow 808 and a guitar that answers.
  rnb: [
    bass('sub', play([[0, 6], [7, 2], [10, 5]], [[37], [36], [29], [34]]), 85),
    chords('epiano', play([[0, 10], [10, 6]], [[53, 56, 60, 63], [51, 55, 58, 60], [51, 56, 60, 67], [49, 53, 56, 60]]), 90),
    melody('cleanguitar', [[4, 75, 2], [6, 72, 2], [8, 68, 6], [20, 70, 2], [22, 67, 2], [24, 63, 6], [36, 75, 2], [38, 72, 2], [40, 67, 2], [42, 65, 6], [52, 72, 2], [54, 70, 2], [56, 65, 6]], 90),
  ],
} satisfies Record<string, TemplateTrack[]>
