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
