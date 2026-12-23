// Every key and mouse gesture of the room, for Hilfe → Tastenkürzel. Only a list to read: the keys
// themselves live where they work (useRoomKeys, usePlaylistKeys, useRollKeys, ChannelRack).
// Keep it in step with them.
export const SHORTCUTS: { area: string; items: [keys: string, what: string][] }[] = [
  { area: 'Überall', items: [
    ['Leertaste', 'Abspielen / Stopp (für mich)'],
    ['L', 'PAT / SONG umschalten'],
    ['F4', 'Neues leeres Pattern'],
    ['F5 · F6 · F7', 'Playlist · Channel Rack · Piano Roll'],
    ['Alt+F8', 'Sound-Browser'],
    ['Strg+Z', 'Eigene Änderung an Noten oder Clips rückgängig'],
    ['Strg+Shift+Z · Strg+Y', 'Wiederherstellen'],
  ] },
  { area: 'Channel Rack', items: [
    ['Klick · Ziehen', 'Step setzen oder löschen · malen'],
    ['Rechtsklick · rechts ziehen', 'Step löschen'],
    ['Pfeiltasten · Enter', 'Zwischen Pads wandern · Step setzen'],
    ['Klick / Rechtsklick aufs Lämpchen', 'Stumm (für mich) / Solo'],
    ['F2', 'Ausgewählte Spur umbenennen'],
  ] },
  { area: 'Piano Roll', items: [
    ['Klick · Ziehen', 'Note setzen · verschieben, rechtes Ende ändert die Länge'],
    ['Shift + Ziehen · Strg + Ziehen', 'Kopieren · Auswählen'],
    ['Rechtsklick', 'Löschen'],
    ['Strg+A · C · V · B', 'Alles auswählen · Kopieren · Einfügen · Duplizieren'],
    ['↑ ↓ (Strg: Oktave) · ← →', 'Auswahl transponieren · verschieben'],
    ['Entf · Esc', 'Auswahl löschen · aufheben'],
    ['Strg / Alt + Mausrad', 'Waagrecht / senkrecht zoomen'],
  ] },
  { area: 'Playlist', items: [
    ['P · B · D · T · E · Z', 'Stift · Pinsel · Löschen · Stumm · Auswahl · Zoom'],
    ['Shift + Ziehen · Strg + Ziehen', 'Clip kopieren · Auswählen'],
    ['Rechtsklick', 'Clip löschen'],
    ['Strg+A · Strg+B', 'Alles auswählen · Auswahl duplizieren'],
    ['Pfeiltasten · Enter', 'Clip verschieben · sein Pattern öffnen'],
    ['Entf · Esc', 'Auswahl löschen · aufheben'],
    ['Strg / Alt + Mausrad', 'Waagrecht / senkrecht zoomen'],
  ] },
]
