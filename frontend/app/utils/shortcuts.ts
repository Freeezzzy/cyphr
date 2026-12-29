// Every key and mouse gesture of the room, for Hilfe → Tastenkürzel. Only a list to read: the keys
// themselves live where they work (useRoomKeys, usePlaylistKeys, useRollKeys, ChannelRack).
// Keep it in step with them.
type Shortcuts = { area: string; items: [keys: string, what: string][] }[]

// What fingers do (useTouch, useRollTouch, usePlaylistTouch); first in the list on a touch screen.
export const GESTURES: Shortcuts = [
  { area: 'Finger: Channel Rack', items: [
    ['Wischen', 'Scrollen'],
    ['Tippen', 'Step setzen oder löschen'],
    ['Halten und ziehen', 'Mehrere Steps setzen oder löschen'],
    ['Radieren, dann wischen', 'Steps löschen, auch über mehrere Spuren (zwei Finger scrollen)'],
    ['Spurnamen halten', 'Menü: Solo, Lautstärke, Panorama, Löschen …'],
  ] },
  { area: 'Finger: Piano Roll und Playlist', items: [
    ['Wischen', 'Scrollen'],
    ['Tippen auf eine leere Stelle', 'Note oder Pattern setzen'],
    ['Tippen auf Note oder Clip', 'Auswählen: löschen, duplizieren, stumm'],
    ['Halten und ziehen', 'Verschieben, auf leerer Stelle auswählen'],
    ['Griff rechts an der Auswahl ziehen', 'Länge ändern'],
    ['Zwei Finger', 'Zoomen und scrollen'],
    ['Pinsel, Löschen, Stumm, Auswahl', 'Ein Finger benutzt das Werkzeug, zwei scrollen'],
  ] },
]

export const SHORTCUTS: Shortcuts = [
  { area: 'Überall', items: [
    ['Leertaste', 'Abspielen / Stopp (für mich)'],
    ['L', 'PAT / SONG umschalten'],
    ['F4', 'Neues leeres Pattern'],
    ['Num + · Num −', 'Nächstes · voriges Pattern'],
    ['F5 · F6 · F7', 'Playlist · Channel Rack · Piano Roll'],
    ['Alt+F8 · Alt+F9', 'Sound-Browser · Chat und Kommentare'],
    ['Strg+Z', 'Eigene Änderung an Noten oder Clips rückgängig'],
    ['Strg+Shift+Z · Strg+Y', 'Wiederherstellen'],
  ] },
  { area: 'Chat und Kommentare', items: [
    ['Enter · Shift+Enter', 'Senden · neue Zeile'],
    ['Esc', 'Bearbeiten abbrechen · Leiste schließen'],
  ] },
  { area: 'Channel Rack', items: [
    ['Klick · Ziehen', 'Step setzen oder löschen · malen'],
    ['Rechtsklick · rechts ziehen', 'Step löschen'],
    ['Pfeiltasten · Enter (im Raster)', 'Zwischen Pads wandern · Step setzen'],
    ['Klick / Rechtsklick aufs Lämpchen', 'Stumm (für mich) / Solo'],
    ['↑ ↓ · Alt+↑ ↓', 'Spur auswählen · ausgewählte Spur verschieben'],
    ['F2 · Alt+Entf', 'Ausgewählte Spur umbenennen · löschen'],
  ] },
  { area: 'Piano Roll', items: [
    ['P · B · D · T · E · Z', 'Stift · Pinsel · Löschen · Stumm (für alle) · Auswahl · Zoom'],
    ['Klick · Ziehen', 'Note setzen · verschieben, rechtes Ende ändert die Länge'],
    ['Shift + Ziehen · Strg + Ziehen', 'Kopieren · Auswählen'],
    ['Rechtsklick', 'Löschen'],
    ['Strg+A · C · X · V · B', 'Alles auswählen · Kopieren · Ausschneiden · Einfügen · Duplizieren'],
    ['↑ ↓ (Strg: Oktave) · ← →', 'Auswahl transponieren · verschieben'],
    ['Entf · Esc', 'Auswahl löschen · aufheben'],
    ['Strg / Alt + Mausrad', 'Waagrecht / senkrecht zoomen'],
  ] },
  { area: 'Playlist', items: [
    ['P · B · D · T · E · Z', 'Stift · Pinsel · Löschen · Stumm · Auswahl · Zoom'],
    ['Shift + Ziehen · Strg + Ziehen', 'Clip kopieren · Auswählen'],
    ['Rechtsklick', 'Clip löschen'],
    ['Strg+A · Strg+B', 'Alles auswählen · Auswahl duplizieren'],
    ['Strg+C · X · V', 'Kopieren · Ausschneiden · an der Startmarke einfügen'],
    ['Pfeiltasten · Enter', 'Clip verschieben · sein Pattern öffnen'],
    ['Entf · Esc', 'Auswahl löschen · aufheben'],
    ['Strg / Alt + Mausrad', 'Waagrecht / senkrecht zoomen'],
  ] },
]
