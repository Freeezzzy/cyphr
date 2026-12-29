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

const bass = (notes: MelodicNote[], volume = 75): TemplateTrack => ({ name: 'Bass', sound: 'synthbass', steps: STEPS, notes, volume })
const rumble = (notes: MelodicNote[], volume: number): TemplateTrack => ({ ...bass(notes, volume), sound: 'rumble' })
const chords = (sound: TemplateTrack['sound'], notes: MelodicNote[], volume: number): TemplateTrack => ({ name: 'Akkorde', sound, steps: STEPS, notes, volume })
const melody = (sound: TemplateTrack['sound'], notes: MelodicNote[], volume: number): TemplateTrack => ({ name: 'Melodie', sound, steps: STEPS, notes, volume })

const EIGHTHS: Hit[] = [0, 2, 4, 6, 8, 10, 12, 14].map(start => [start, 2])

export const HARMONIES = {
  // A minor: Am7, Fmaj7, Dm7, E7. The bass follows the kick.
  hiphop: [
    bass(play([[0, 4], [7, 2], [10, 4]], [[33], [41], [38], [40]])),
    chords('piano', play([[0, 7], [10, 4]], [[57, 60, 64, 67], [57, 60, 64, 65], [57, 60, 62, 65], [56, 59, 62, 64]]), 75),
    melody('lead', [[2, 72, 2], [4, 76, 4], [10, 74, 2], [12, 72, 4], [18, 69, 2], [20, 72, 4], [26, 76, 2], [28, 72, 4], [34, 77, 2], [36, 74, 4], [42, 72, 2], [44, 69, 4], [50, 71, 2], [52, 68, 4], [58, 71, 2], [60, 76, 4]], 80),
  ],
  // G minor: Gm, E♭, Cm, D. Long pads, a bell-like piano on top.
  trap: [
    bass(play([[0, 6], [7, 3], [10, 6]], [[31], [39], [36], [38]]), 80),
    chords('pad', play([[0, 16]], [[55, 58, 62], [55, 58, 63], [55, 60, 63], [54, 57, 62]]), 70),
    melody('piano', [[0, 74, 3], [3, 70, 3], [6, 67, 2], [8, 74, 3], [11, 70, 3], [14, 69, 2], [16, 75, 3], [19, 70, 3], [22, 67, 2], [24, 75, 3], [27, 70, 3], [30, 67, 2], [32, 72, 3], [35, 67, 3], [38, 63, 2], [40, 72, 3], [43, 67, 3], [46, 70, 2], [48, 74, 3], [51, 69, 3], [54, 66, 2], [56, 72, 3], [59, 69, 3], [62, 66, 2]], 90),
  ],
  // A minor: Am, Dm, G, Am. The chords only on two and four (the skank), the bass carries the tune.
  reggae: [
    bass(play([[0, 3, 0], [6, 2, 0], [8, 3, 2], [12, 2, 1], [14, 2, 0]], [[33, 36, 40], [38, 41, 45], [31, 35, 38], [33, 36, 40]]), 80),
    chords('piano', play([[4, 2], [12, 2]], [[57, 60, 64], [57, 62, 65], [55, 59, 62], [57, 60, 64]]), 80),
    melody('lead', [[2, 76, 2], [4, 76, 2], [6, 74, 2], [8, 72, 6], [18, 77, 2], [20, 77, 2], [22, 76, 2], [24, 74, 6], [34, 74, 2], [36, 74, 2], [38, 72, 2], [40, 71, 6], [50, 72, 2], [52, 71, 2], [54, 67, 2], [56, 69, 6]], 80),
  ],
  // C major: C, G, Am, F, the four chords of countless pop songs.
  pop: [
    bass(play([[0, 4], [6, 2], [8, 6], [14, 2]], [[36], [31], [33], [41]])),
    chords('piano', play([[0, 4], [4, 4], [8, 4], [12, 4]], [[60, 64, 67], [59, 62, 67], [57, 60, 64], [57, 60, 65]]), 70),
    melody('lead', [[0, 76, 2], [2, 76, 2], [4, 79, 4], [8, 76, 2], [10, 74, 2], [12, 72, 4], [16, 74, 2], [18, 74, 2], [20, 79, 4], [24, 74, 2], [26, 72, 2], [28, 71, 4], [32, 72, 2], [34, 72, 2], [36, 76, 4], [40, 72, 2], [42, 71, 2], [44, 69, 4], [48, 69, 2], [50, 72, 2], [52, 77, 4], [56, 76, 2], [58, 74, 2], [60, 72, 4]], 75),
  ],
  // E minor: Em, C, G, D as power chords (without a third), driven in eighths.
  rock: [
    bass(play(EIGHTHS, [[28], [36], [31], [38]])),
    chords('lead', play(EIGHTHS, [[40, 47, 52], [48, 55, 60], [43, 50, 55], [50, 57, 62]]), 65),
    melody('piano', [[0, 76, 4], [4, 79, 2], [6, 76, 2], [8, 74, 4], [12, 71, 4], [16, 72, 6], [22, 74, 2], [24, 76, 8], [32, 74, 4], [36, 71, 2], [38, 74, 2], [40, 79, 8], [48, 78, 4], [52, 76, 2], [54, 74, 2], [56, 69, 4], [60, 74, 4]], 95),
  ],
  // A minor: Am7, Em7, Fmaj7, G. Syncopated piano stabs, the bass between the kicks.
  house: [
    bass(play([[2, 2, 0], [6, 2, 0], [10, 2, 0], [14, 2, 1]], [[33, 45], [40, 52], [41, 53], [43, 55]])),
    chords('piano', play([[0, 2], [3, 2], [6, 2], [10, 2], [13, 2]], [[57, 60, 64, 67], [55, 59, 62, 64], [57, 60, 64, 65], [55, 59, 62, 67]]), 70),
    melody('lead', [[0, 76, 2], [3, 74, 2], [6, 72, 2], [10, 69, 4], [16, 74, 2], [19, 71, 2], [22, 67, 2], [26, 71, 4], [32, 72, 2], [35, 69, 2], [38, 72, 2], [42, 76, 4], [48, 74, 2], [51, 71, 2], [54, 74, 2], [58, 79, 4]], 80),
  ],
  // The hard styles. What they share: a distorted low end that leaves room for the kick, few notes,
  // hard stabs without a third, and a hook that repeats a short rhythm against the beat.
  // F minor: F, F, D♭, E♭. The bass answers every kick, the hook goes three-three-two.
  bounce: [
    rumble(play([[2, 1], [3, 1], [6, 2], [10, 1], [11, 1], [14, 2]], [[29], [29], [25], [27]]), 85),
    chords('rave', play([[3, 1], [6, 1], [11, 1], [14, 1]], [[53, 60, 65], [53, 60, 65], [49, 56, 61], [51, 58, 63]]), 60),
    melody('rave', [[0, 65, 2], [3, 65, 2], [6, 68, 2], [8, 72, 2], [11, 70, 2], [14, 68, 2], [16, 65, 2], [19, 65, 2], [22, 68, 2], [24, 73, 3], [27, 72, 3], [30, 68, 2], [32, 65, 2], [35, 65, 2], [38, 68, 2], [40, 77, 3], [43, 75, 3], [46, 73, 2], [48, 72, 3], [51, 70, 3], [54, 67, 2], [56, 70, 3], [59, 67, 3], [62, 63, 2]], 80),
  ],
  // A minor: Am, F, Dm, Em, darker than the usual four chords. Rolling bass, chopped chords, a fast broken-chord lead.
  trance: [
    rumble(play([1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15].map((start): Hit => [start, 1]), [[33], [29], [26], [28]]), 80),
    chords('rave', play([2, 3, 6, 7, 10, 11, 14, 15].map((start): Hit => [start, 1]), [[57, 60, 64], [57, 60, 65], [57, 62, 65], [55, 59, 64]]), 55),
    melody('rave', play([[0, 2, 3], [2, 1, 1], [3, 2, 3], [5, 1, 1], [6, 2, 2], [8, 2, 3], [10, 1, 1], [11, 2, 2], [13, 1, 0], [14, 2, 1]], [[69, 72, 76, 81], [69, 72, 77, 81], [69, 74, 77, 81], [67, 71, 76, 83]]), 75),
  ],
  // F Phrygian: the dark half step from F to G♭. No chord changes, only the rumble, an acid riff and two stabs a bar.
  schranz: [
    rumble(play([1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15].map((start): Hit => [start, 1]), [[29], [29], [29], [30]]), 85),
    chords('rave', play([[3, 1], [6, 1]], [[41, 48, 53], [41, 48, 53], [41, 48, 53], [42, 49, 54]]), 65),
    melody('acid', play([[0, 1, 0], [2, 1, 0], [3, 1, 3], [5, 1, 0], [6, 2, 1], [8, 1, 0], [10, 1, 2], [11, 1, 0], [13, 1, 3], [14, 2, 1]], [[53, 54, 56, 65], [53, 54, 56, 65], [53, 54, 56, 65], [53, 54, 60, 66]]), 80),
  ],
} satisfies Record<string, TemplateTrack[]>
