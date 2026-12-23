import { check, checkList, supabase } from './client.js'
import { MELODIC_SOUNDS } from '../templates.js'
import { DEFAULT_PITCH, setStep, toTrack, TRACK_COLUMNS, type TrackRow } from './music.js'

// wanted: true = the step should be set, false = it should be cleared.
export type Suggestion = { trackId: string; start: number; pitch: number; wanted: boolean; userId: string }

type SuggestionRow = { track_id: string; start: number; pitch: number; wanted: boolean; user_id: string }

function toSuggestion(row: SuggestionRow): Suggestion {
  return { trackId: row.track_id, start: row.start, pitch: row.pitch, wanted: row.wanted, userId: row.user_id }
}

// Every change of ownership is one conditional update: it only happens if the track is in the
// expected state (free for claiming, mine for everything else). Two people claiming the same
// free track at the same moment: the database lets exactly one of them through.
async function updateTrack(trackId: string, changes: Record<string, unknown>, condition: { owner_id: string | null }) {
  let query = supabase.from('tracks').update(changes).eq('id', trackId)
  query = condition.owner_id === null ? query.is('owner_id', null) : query.eq('owner_id', condition.owner_id)
  const row = check(await query.select(TRACK_COLUMNS).maybeSingle())
  return row ? toTrack(row as TrackRow) : undefined
}

// Only the owner chooses the sound of a track.
// Switching to a drum: notes on other pitches would be silent and invisible, so they go.
export async function setTrackSound(trackId: string, userId: string, sound: string) {
  const track = await updateTrack(trackId, { sound }, { owner_id: userId })
  if (track && !(MELODIC_SOUNDS as readonly string[]).includes(sound)) {
    check(await supabase.from('notes').delete().eq('track_id', trackId).neq('pitch', DEFAULT_PITCH))
    check(await supabase.from('suggestions').delete().eq('track_id', trackId).neq('pitch', DEFAULT_PITCH))
  }
  return track
}

export function claimTrack(trackId: string, userId: string) {
  return updateTrack(trackId, { owner_id: userId }, { owner_id: null })
}

// Releasing also unlocks the track; open suggestions lose their addressee and are dropped.
export async function releaseTrack(trackId: string, userId: string) {
  const track = await updateTrack(trackId, { owner_id: null, locked: false }, { owner_id: userId })
  if (track) check(await supabase.from('suggestions').delete().eq('track_id', trackId))
  return track
}

export function lockTrack(trackId: string, userId: string, locked: boolean) {
  return updateTrack(trackId, { locked }, { owner_id: userId })
}

export async function listSuggestions(trackIds: string[]) {
  const rows = checkList(await supabase.from('suggestions').select('track_id, start, pitch, wanted, user_id').in('track_id', trackIds))
  return rows.map(toSuggestion)
}

// A newer suggestion for the same step replaces the older one.
export async function saveSuggestion({ trackId, start, pitch, wanted, userId }: Suggestion) {
  check(await supabase.from('suggestions').upsert({ track_id: trackId, start, pitch, wanted, user_id: userId }))
}

export async function deleteSuggestion(trackId: string, start: number, pitch = DEFAULT_PITCH) {
  check(await supabase.from('suggestions').delete().match({ track_id: trackId, start, pitch }))
}

// The owner decides about all open suggestions of a track at once. Accepting applies them as notes.
// Returns the suggestions that were decided, so everyone can apply the same result.
export async function resolveSuggestions(trackId: string, accept: boolean) {
  const rows = checkList(await supabase.from('suggestions').delete().eq('track_id', trackId).select('track_id, start, pitch, wanted, user_id'))
  const decided = rows.map(toSuggestion)
  if (accept) for (const suggestion of decided) await setStep(trackId, suggestion.start, suggestion.wanted, suggestion.pitch)
  return decided
}
