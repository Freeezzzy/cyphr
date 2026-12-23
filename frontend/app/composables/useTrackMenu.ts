import type { Track } from '~/types/room'

// The channel menu of the channel rack (right click on a channel's name, as in FL Studio) and
// the channel I selected last (a left click on its name). F2 renames the selected channel.
// Renaming, changing the sound and deleting are for the owner only; anyone may clone.
export function useTrackMenu() {
  const menu = useState<{ trackId: string; x: number; y: number } | null>('trackMenu', () => null)
  const selected = useState<string | null>('selectedTrack', () => null)
  const { tracks, changeTrack, cloneTrack, deleteTrack } = useRoom()
  const { isMine } = useOwnership()
  const { chooseSound } = useTrackDialog()

  function rename(track: Track) {
    if (!isMine(track)) return
    const name = window.prompt('Neuer Name für die Spur', track.name)?.trim()
    if (name && name !== track.name) changeTrack(track.id, { name: name.slice(0, 24) })
  }

  function remove(track: Track) {
    if (isMine(track) && window.confirm(`„${track.name}“ mit allen Noten in allen Patterns löschen?`)) deleteTrack(track.id)
  }

  return {
    menu,
    selected,
    open: (trackId: string, x: number, y: number) => (menu.value = { trackId, x, y }),
    close: () => (menu.value = null),
    rename,
    remove,
    clone: (track: Track) => tracks.value.length < MAX_TRACKS && cloneTrack(track),
    chooseSound: (track: Track) => isMine(track) && chooseSound(track.id),
    renameSelected: () => {
      const track = tracks.value.find(t => t.id === selected.value)
      if (track) rename(track)
    },
  }
}
