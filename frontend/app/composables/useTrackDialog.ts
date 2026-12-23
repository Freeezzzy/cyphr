// The same limit as on the server: more rows than this no longer fit on a screen anyway.
export const MAX_TRACKS = 16
// What a sound carries when it is dragged from the sound browser into the channel rack.
export const SOUND_DRAG = 'application/x-cyphr-sound'

// Which track dialog is open: adding a track (trackId null), choosing the sound of a track, or none.
// Shared state, because it is opened from the grid and from the owner menu of a track.
export function useTrackDialog() {
  const target = useState<{ trackId: string | null } | null>('trackDialog', () => null)
  return {
    target,
    addTrack: () => (target.value = { trackId: null }),
    chooseSound: (trackId: string) => (target.value = { trackId }),
    close: () => (target.value = null),
  }
}
