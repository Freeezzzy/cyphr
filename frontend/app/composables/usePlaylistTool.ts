// The tools of the playlist, as in FL Studio, each with its key. Which one I hold is personal.
// The right mouse button removes in every tool, as in FL.
export type PlaylistTool = 'draw' | 'paint' | 'delete' | 'mute' | 'select' | 'zoom'

export const PLAYLIST_TOOLS: { id: PlaylistTool; key: string; label: string; hint: string }[] = [
  { id: 'draw', key: 'P', label: 'Stift', hint: 'Klick setzt das Pattern, Ziehen verschiebt (Shift kopiert), rechter Rand ändert die Länge' },
  { id: 'paint', key: 'B', label: 'Pinsel', hint: 'Ziehen malt das Pattern immer wieder hintereinander' },
  { id: 'delete', key: 'D', label: 'Löschen', hint: 'Klick oder Ziehen löscht Clips' },
  { id: 'mute', key: 'T', label: 'Stumm', hint: 'Klick schaltet einen Clip stumm oder wieder laut – für alle' },
  { id: 'select', key: 'E', label: 'Auswahl', hint: 'Ziehen wählt aus (mit jedem Werkzeug: Strg + Ziehen)' },
  { id: 'zoom', key: 'Z', label: 'Zoom', hint: 'Klick zoomt hinein, Rechtsklick hinaus (überall: Strg/Alt + Mausrad)' },
]

export const usePlaylistTool = () => useState<PlaylistTool>('playlistTool', () => 'draw')
