import type { Track } from '~/types/room'

// Who owns which track, and what a click on a step means for me, in the pattern I am working on:
// a free track, or one released in this pattern, I simply change; otherwise I can only suggest.
export function useOwnership() {
  const { room, notes, suggestions, setStep, applySuggestion } = useRoom()
  const patterns = usePatterns()
  const { user } = useAuth()
  const { send } = useLive()

  function ownerOf(track: Track) {
    return track.ownerId ? room.value?.members.find(member => member.id === track.ownerId) : undefined
  }

  function isMine(track: Track) {
    return !!track.ownerId && track.ownerId === user.value?.id
  }

  // Only someone else's track, locked in this pattern, turns my clicks into suggestions.
  function suggests(track: Track) {
    return track.locked && !isMine(track)
  }

  function pressStep(track: Track, start: number, pitch = DEFAULT_PITCH) {
    const key = stepKey(track.id, start, pitch)
    const on = notes.value[key] !== undefined
    if (!suggests(track)) return setStep(track.id, start, !on, pitch)
    // A second click on my own suggestion takes it back; otherwise I suggest the opposite of what is there.
    const mine = suggestions.value[key]?.userId === user.value?.id
    const suggestion = mine ? null : { patternId: patterns.current.value, trackId: track.id, start, pitch, wanted: !on, userId: user.value!.id }
    applySuggestion(track.id, start, pitch, suggestion)
    send({ type: 'suggest', patternId: patterns.current.value, trackId: track.id, start, pitch, wanted: suggestion?.wanted ?? null })
  }

  // Not applied here: the server decides (two people could claim the same track) and tells everyone.
  const claim = (track: Track) => send({ type: 'claim', trackId: track.id })
  const release = (track: Track) => send({ type: 'release', trackId: track.id })
  const setLocked = (track: Track, locked: boolean) => patterns.setLocked(locked, track.id)
  const resolve = (track: Track, accept: boolean) => send({ type: 'resolve', patternId: patterns.current.value, trackId: track.id, accept })

  return { ownerOf, isMine, suggests, pressStep, claim, release, setLocked, resolve }
}
