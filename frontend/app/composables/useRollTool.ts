// The tools of the piano roll, as in FL Studio: the same letters as in the playlist (see usePlaylistTool),
// for notes. Which one I hold is personal. The right mouse button deletes in every tool but zoom.
export const ROLL_TOOLS: typeof PLAYLIST_TOOLS = [
  { id: 'draw', key: 'P', label: 'Stift', hint: 'Klick setzt eine Note, Ziehen verschiebt (Shift kopiert), rechtes Ende ändert die Länge' },
  { id: 'paint', key: 'B', label: 'Pinsel', hint: 'Ziehen malt Noten hintereinander, so lang wie die zuletzt angefasste' },
  { id: 'delete', key: 'D', label: 'Löschen', hint: 'Klick oder Ziehen löscht Noten' },
  { id: 'mute', key: 'T', label: 'Stumm', hint: 'Klick schaltet eine Note stumm oder wieder laut – für alle' },
  { id: 'select', key: 'E', label: 'Auswahl', hint: 'Ziehen wählt aus (mit jedem Werkzeug: Strg + Ziehen)' },
  { id: 'zoom', key: 'Z', label: 'Zoom', hint: 'Klick zoomt hinein, Rechtsklick hinaus (überall: Strg/Alt + Mausrad)' },
]

export const useRollTool = () => useState<PlaylistTool>('rollTool', () => 'draw')
