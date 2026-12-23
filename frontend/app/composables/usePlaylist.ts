import type { LiveMessage } from '~/types/live'
import type { Clip } from '~/types/room'

type PlaylistMessage = Extract<LiveMessage, { type: 'snapshot' | 'clip' | 'clip-removed' | 'pattern-removed' }>

export const STEPS_PER_BAR = 16
// The playlist always shows at least this much, and grows with the song so there is room behind it.
const MIN_LANES = 12
const MIN_BARS = 64
const ROOM_BEHIND = 16

// The song: where the clips of each pattern lie, and how long each pattern is. The song belongs
// to everyone: anyone places, moves and removes clips. My change applies right away and goes
// to the others; if two people move the same clip at once, the last move wins.
export function usePlaylist() {
  const clips = useState<Record<string, Clip>>('clips', () => ({}))
  const { allNotes } = useRoom()
  const { patterns, cellOf } = usePatterns()
  const { user } = useAuth()
  const { send } = useLive()
  const undo = useUndo()

  // How many bars the notes of a pattern need: its longest track that has a note in it.
  function contentBars(patternId: string) {
    let steps = 0
    for (const key of Object.keys(allNotes.value)) {
      const [pattern, trackId] = key.split(':')
      if (pattern === patternId) steps = Math.max(steps, cellOf(patternId, trackId!).steps)
    }
    return Math.max(1, Math.ceil(steps / STEPS_PER_BAR))
  }

  // A pattern is as long as its notes, or longer if someone set more bars.
  function barsOf(patternId: string) {
    const set = patterns.value.find(p => p.id === patternId)?.bars ?? 0
    return Math.max(set, contentBars(patternId))
  }

  // A clip lasts as long as someone dragged its right edge to, or else as long as its pattern.
  const clipBars = (clip: Clip) => clip.length ?? barsOf(clip.patternId)

  // The song ends with its last clip; 0 = no clips yet.
  const songBars = computed(() => Math.max(0, ...Object.values(clips.value).map(clip => clip.bar + clipBars(clip))))
  // Where the song starts when I play it (a click on the bar numbers, as in FL). Personal.
  const songStart = useState('songStart', () => 0)
  // Lanes I muted with their light; personal, like muting a channel.
  const mutedLanes = useState<Record<number, boolean>>('mutedLanes', () => ({}))
  const lanes = computed(() => Math.max(MIN_LANES, ...Object.values(clips.value).map(clip => clip.lane + 2)))
  const bars = computed(() => Math.max(MIN_BARS, songBars.value + ROOM_BEHIND))

  function receive(message: PlaylistMessage) {
    switch (message.type) {
      case 'snapshot':
        clips.value = Object.fromEntries(message.clips.map(clip => [clip.id, clip]))
        return
      case 'clip':
        clips.value = { ...clips.value, [message.clip.id]: message.clip }
        return
      case 'clip-removed': return drop(message.clipId)
      case 'pattern-removed':
        clips.value = Object.fromEntries(Object.entries(clips.value).filter(([, clip]) => clip.patternId !== message.patternId))
    }
  }

  function drop(clipId: string) {
    const { [clipId]: _gone, ...rest } = clips.value
    clips.value = rest
  }

  // My own changes are remembered for undo (see useUndo); those of the others arrive through receive().
  function set(clip: Clip) {
    undo.record({ kind: 'clip', id: clip.id, before: clips.value[clip.id] ?? null, after: clip })
    clips.value = { ...clips.value, [clip.id]: clip }
    send({ type: 'clip-set', clip })
  }

  return {
    clips: readonly(clips),
    songBars,
    lanes,
    bars,
    contentBars,
    barsOf,
    clipBars,
    songStart,
    mutedLanes,
    toggleLane: (lane: number) => (mutedLanes.value = { ...mutedLanes.value, [lane]: !mutedLanes.value[lane] }),
    receive,
    // Places a pattern (or a copy of a clip, with its length); returns the new clip.
    place(patternId: string, lane: number, bar: number, length: number | null = null) {
      const clip = { id: crypto.randomUUID(), patternId, lane: Math.max(0, lane), bar: Math.max(0, bar), length, muted: false, userId: user.value?.id }
      set(clip)
      return clip
    },
    // The mute tool: the clip stays but is silent, for everyone.
    setMuted: (clip: Clip, muted: boolean) => set({ ...clip, muted }),
    move: (clip: Clip, lane: number, bar: number) => set({ ...clip, lane: Math.max(0, lane), bar: Math.max(0, bar) }),
    // The length in bars; as long as the pattern again counts as "not set", so it follows the pattern.
    resize: (clip: Clip, length: number) => set({ ...clip, length: length === barsOf(clip.patternId) ? null : Math.max(1, length) }),
    // Puts a clip back as it was (undo).
    restore: (clip: Clip) => set(clip),
    remove: (clipId: string) => {
      if (clips.value[clipId]) undo.record({ kind: 'clip', id: clipId, before: clips.value[clipId]!, after: null })
      drop(clipId)
      send({ type: 'clip-remove', clipId })
    },
  }
}
