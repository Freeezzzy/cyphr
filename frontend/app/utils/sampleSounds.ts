// Recorded sounds that come with the app, for the presets (see backend/src/presets.ts) and for every room.
// The files lie in private storage; a browser loads one when a track uses it or someone listens to it.
// bpm: a finished loop of four bars at this tempo.
export type SampleSound = { id: string; name: string; bpm?: number }

export const ROCK_KIT: SampleSound[] = [
  { id: 'rock-kick', name: 'Rock Kick' },
  { id: 'rock-snare', name: 'Rock Snare' },
  { id: 'rock-sidestick', name: 'Rock Sidestick' },
  { id: 'rock-hihat', name: 'Rock Hi-Hat' },
  { id: 'rock-halfopen', name: 'Rock Hi-Hat halb offen' },
  { id: 'rock-tom1', name: 'Rock Tom hoch' },
  { id: 'rock-tom2', name: 'Rock Tom mittel' },
  { id: 'rock-tom3', name: 'Rock Tom tief' },
  { id: 'rock-tom4', name: 'Rock Standtom' },
  { id: 'rock-ride', name: 'Rock Ride' },
  { id: 'rock-crash', name: 'Rock Crash' },
  { id: 'rock-splash', name: 'Rock Splash' },
]

export const CLUB_DRUMS: SampleSound[] = [
  { id: 'trance-kick', name: 'Trance Kick' },
  { id: 'trance-clap', name: 'Trance Clap' },
  { id: 'trance-hihat', name: 'Trance Hi-Hat' },
  { id: 'trance-openhat', name: 'Trance Open Hat' },
  { id: 'trance2-kick', name: 'Trance 2 Kick' },
  { id: 'bounce-kick', name: 'Bounce Kick' },
  { id: 'bounce-clap', name: 'Bounce Clap' },
  { id: 'bounce-hihat', name: 'Bounce Hi-Hat' },
  { id: 'bounce-openhat', name: 'Bounce Open Hat' },
  { id: 'schranz-kick', name: 'Schranz Kick' },
  { id: 'schranz-clap', name: 'Schranz Clap' },
  { id: 'schranz-hihat', name: 'Schranz Hi-Hat' },
  { id: 'schranz-openhat', name: 'Schranz Open Hat' },
  { id: 'hardgroove-kick', name: 'Hardgroove Kick' },
  { id: 'hardgroove-clap', name: 'Hardgroove Clap' },
  { id: 'acid-kick', name: 'Acid Kick' },
  { id: 'acid-clap', name: 'Acid Clap' },
  { id: 'acid-hihat', name: 'Acid Hi-Hat' },
  { id: 'acid-openhat', name: 'Acid Open Hat' },
]

// Not offered in the sound lists: they belong to their preset.
export const LOOPS: SampleSound[] = [
  { id: 'hiphop-melodie', name: 'Hip-Hop Melodie', bpm: 90 },
  { id: 'hiphop-drums', name: 'Hip-Hop Drums', bpm: 90 },
  { id: 'trap-melodie', name: 'Trap Melodie', bpm: 140 },
  { id: 'trap-drums', name: 'Trap Drums', bpm: 140 },
  { id: 'trap2-melodie', name: 'Trap 2 Melodie', bpm: 138 },
  { id: 'trap2-drums', name: 'Trap 2 Drums', bpm: 138 },
  { id: 'rnb-melodie', name: 'R&B Melodie', bpm: 83 },
  { id: 'rnb-drums', name: 'R&B Drums', bpm: 83 },
  { id: 'reggae-drums', name: 'Reggae Drums', bpm: 78 },
  { id: 'reggae-percussion', name: 'Reggae Percussion', bpm: 78 },
  { id: 'reggae-bass', name: 'Reggae Bass', bpm: 78 },
  { id: 'reggae-gitarre', name: 'Reggae Gitarre', bpm: 78 },
  { id: 'reggae-orgel', name: 'Reggae Orgel', bpm: 78 },
  { id: 'reggae-blaeser', name: 'Reggae Bläser', bpm: 78 },
  { id: 'reggaeton-melodie', name: 'Reggaeton Melodie', bpm: 95 },
  { id: 'reggaeton-drums', name: 'Reggaeton Drums', bpm: 95 },
  { id: 'pop-gitarre', name: 'Pop Gitarre', bpm: 110 },
  { id: 'pop2-melodie', name: 'Pop 2 Melodie', bpm: 100 },
  { id: 'pop2-drums', name: 'Pop 2 Drums', bpm: 100 },
  { id: 'pop3-melodie', name: 'Pop 3 Melodie', bpm: 100 },
  { id: 'pop3-drums', name: 'Pop 3 Drums', bpm: 100 },
  { id: 'rock-gitarren', name: 'Rock Gitarren', bpm: 150 },
  { id: 'house-melodie', name: 'House Melodie', bpm: 128 },
  { id: 'house-drums', name: 'House Drums', bpm: 128 },
  { id: 'trance-bass', name: 'Trance Bass', bpm: 150 },
  { id: 'trance-arp', name: 'Trance Arp', bpm: 150 },
  { id: 'trance-akkorde', name: 'Trance Akkorde', bpm: 150 },
  { id: 'trance2-bass', name: 'Trance 2 Bass', bpm: 150 },
  { id: 'trance2-arp', name: 'Trance 2 Arp', bpm: 150 },
  { id: 'bounce-bass', name: 'Bounce Bass', bpm: 153 },
  { id: 'bounce-rumble', name: 'Bounce Rumble', bpm: 153 },
  { id: 'bounce-lead', name: 'Bounce Lead', bpm: 153 },
  { id: 'schranz-bass', name: 'Schranz Bass', bpm: 156 },
  { id: 'schranz-rumble', name: 'Schranz Rumble', bpm: 156 },
  { id: 'schranz-percussion', name: 'Schranz Percussion', bpm: 156 },
  { id: 'schranz-arp', name: 'Schranz Arp', bpm: 156 },
  { id: 'schranz-akkorde', name: 'Schranz Akkorde', bpm: 156 },
  { id: 'hardgroove-hihats', name: 'Hardgroove Hi-Hats', bpm: 140 },
  { id: 'hardgroove-bass', name: 'Hardgroove Bass', bpm: 140 },
  { id: 'hardgroove-perc1', name: 'Hardgroove Percussion 1', bpm: 140 },
  { id: 'hardgroove-perc2', name: 'Hardgroove Percussion 2', bpm: 140 },
  { id: 'hardgroove-stabs', name: 'Hardgroove Stabs', bpm: 140 },
  { id: 'hardgroove-vocal', name: 'Hardgroove Vocal', bpm: 140 },
  { id: 'acid-bass', name: 'Acid Bass', bpm: 150 },
  { id: 'acid-303', name: 'Acid Acid', bpm: 150 },
  { id: 'acid-pad', name: 'Acid Pad', bpm: 150 },
]

const SAMPLE_SOUNDS = new Map([...ROCK_KIT, ...CLUB_DRUMS, ...LOOPS].map(sound => [sound.id, sound]))

export function sampleSound(id: string) {
  return SAMPLE_SOUNDS.get(id)
}

// The tempo of a loop, or undefined for any other sound.
export function loopBpm(id: string) {
  return SAMPLE_SOUNDS.get(id)?.bpm
}
