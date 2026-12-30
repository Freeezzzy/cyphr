import { PRESETS } from './presets.js'

// Styles a new room can start from: a tempo and tracks. The beats themselves are in presets.ts.
// A step is a sixteenth note; notes lists the steps (counted from 0) that are set.
// A track shorter than 16 steps loops on its own (polymeter): it lands on the one again later.
// Melodic sounds play notes of any pitch; all others always sit on one pitch.
export const MELODIC_SOUNDS = ['synthbass', 'rumble', 'sub', 'piano', 'epiano', 'organ', 'guitar', 'cleanguitar', 'bell', 'lead', 'pad', 'rave', 'acid'] as const
export const STOCK_SOUNDS = ['kick', 'hardkick', 'snare', 'clap', 'hat', 'openhat', 'rim', 'bass', ...MELODIC_SOUNDS] as const
// volume: the channel's knob, 80 if missing.
export type TemplateTrack = { name: string; sound: string; steps: number; notes: number[]; volume?: number }
export type Template = { id: string; name: string; bpm: number; tracks: TemplateTrack[] }

export const TEMPLATES: Template[] = [
  {
    id: 'empty', name: 'Leer', bpm: 100,
    tracks: [
      { name: 'Kick', sound: 'kick', steps: 16, notes: [] },
      { name: 'Snare', sound: 'snare', steps: 16, notes: [] },
      { name: 'Hi-Hat', sound: 'hat', steps: 16, notes: [] },
    ],
  },
  ...PRESETS,
]

export function findTemplate(id: string) {
  return TEMPLATES.find(template => template.id === id)
}
