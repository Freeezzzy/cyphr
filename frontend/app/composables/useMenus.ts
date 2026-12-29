// The menu bar's content, as in FL Studio: every feature of the room can be found here, with its key.
// Only what Cyphr really has. Each entry calls the same function as its button elsewhere.
export interface MenuItem { label: string; keys?: string; run: () => void; disabled?: boolean; checked?: boolean }
export interface Menu { label: string; items: MenuItem[] }

export function useMenus() {
  const { room, tracks } = useRoom()
  const { invite } = useInvite()
  const { isMine } = useOwnership()
  const { addTrack } = useTrackDialog()
  const trackMenu = useTrackMenu()
  const patternActions = usePatternActions()
  const { patterns, current } = usePatterns()
  const { frames, browserOpen, chatOpen, pickerOpen, show, toggle, arrange } = useWindows()
  const { undo, redo, canUndo, canRedo } = useUndoActions()
  const { openPlace } = useChatPanel()
  const versionsOpen = useState('versionsOpen', () => false)
  const exportOpen = useState('exportOpen', () => false)
  const shortcutsOpen = useState('shortcutsOpen', () => false)

  const selected = computed(() => tracks.value.find(track => track.id === trackMenu.selected.value))
  const full = computed(() => tracks.value.length >= MAX_TRACKS)
  const notMine = computed(() => !selected.value || !isMine(selected.value))

  return computed<Menu[]>(() => [
    { label: 'Datei', items: [
      { label: 'Einladen …', run: () => room.value && invite(room.value) },
      { label: 'Versionen …', run: () => (versionsOpen.value = true) },
      { label: 'Exportieren …', run: () => (exportOpen.value = true) },
      { label: 'Zu meinen Räumen', run: () => navigateTo('/') },
    ] },
    { label: 'Bearbeiten', items: [
      { label: 'Rückgängig', keys: 'Strg+Z', run: undo, disabled: !canUndo.value },
      { label: 'Wiederherstellen', keys: 'Strg+Shift+Z', run: redo, disabled: !canRedo.value },
      { label: 'Spur umbenennen …', keys: 'F2', run: trackMenu.renameSelected, disabled: notMine.value },
      { label: 'Sound der Spur wechseln …', run: () => selected.value && trackMenu.chooseSound(selected.value), disabled: notMine.value },
      { label: 'Spur klonen', run: () => selected.value && trackMenu.clone(selected.value), disabled: !selected.value || full.value },
      { label: 'Spur kommentieren …', run: () => selected.value && openPlace({ kind: 'track', id: selected.value.id }), disabled: !selected.value },
      { label: 'Spur löschen …', run: () => selected.value && trackMenu.remove(selected.value), disabled: notMine.value },
    ] },
    { label: 'Hinzufügen', items: [
      { label: 'Spur …', run: addTrack, disabled: full.value },
      { label: 'Pattern', run: patternActions.create },
    ] },
    { label: 'Patterns', items: [
      { label: 'Neues Pattern', keys: 'F4', run: patternActions.create },
      { label: 'Pattern duplizieren', run: patternActions.duplicate },
      { label: 'Pattern umbenennen …', run: patternActions.renameCurrent },
      { label: 'Pattern kommentieren …', run: () => openPlace({ kind: 'pattern', id: current.value }) },
      { label: 'Pattern löschen …', run: patternActions.removeCurrent, disabled: patterns.value.length < 2 },
    ] },
    { label: 'Ansicht', items: [
      ...WINDOWS.map(w => ({ label: w.label, keys: w.key, run: () => toggle(w.id), checked: !!frames.value?.[w.id].open })),
      { label: 'Sound-Browser', keys: 'Alt+F8', run: () => (browserOpen.value = !browserOpen.value), checked: browserOpen.value },
      { label: 'Chat und Kommentare', keys: 'Alt+F9', run: () => (chatOpen.value = !chatOpen.value), checked: chatOpen.value },
      { label: 'Pattern-Liste in der Playlist', run: () => ((pickerOpen.value = !pickerOpen.value), show('song')), checked: pickerOpen.value },
      { label: 'Fenster anordnen', run: arrange },
    ] },
    { label: 'Hilfe', items: [
      { label: 'Gesten und Tastenkürzel', run: () => (shortcutsOpen.value = true) },
    ] },
  ])
}
