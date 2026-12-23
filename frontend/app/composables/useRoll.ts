// Which melodic track the piano roll shows. Personal view state: it changes nothing for the others.
export function useRoll() {
  const trackId = useState<string | null>('rollTrack', () => null)
  const { show } = useWindows()

  return {
    trackId,
    // Opens the piano roll window on this track (and brings it to the front).
    show(id: string) {
      trackId.value = id
      show('roll')
    },
  }
}
