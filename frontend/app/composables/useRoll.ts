// Which window I look at (channel rack, piano roll or playlist) and which melodic track the piano roll
// shows. Personal view state: it changes nothing for the others.
export type RoomView = 'rack' | 'roll' | 'song'

export const useRoomView = () => useState<RoomView>('roomView', () => 'rack')

export function useRoll() {
  const trackId = useState<string | null>('rollTrack', () => null)
  const view = useRoomView()

  return {
    trackId,
    // Opens the piano roll window on this track.
    show(id: string) {
      trackId.value = id
      view.value = 'roll'
    },
  }
}
