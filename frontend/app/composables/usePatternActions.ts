// What can be done with the patterns, shared by the pattern picker in the toolbar and the
// "Patterns" menu of the menu bar, so both do exactly the same.
export function usePatternActions() {
  const { patterns, current, add, rename, remove } = usePatterns()
  const pattern = computed(() => patterns.value.find(p => p.id === current.value))

  function nextName(base = 'Pattern') {
    // A copy counts from 2 ("Drums 2"); a new pattern from the number of patterns.
    let n = base === 'Pattern' ? patterns.value.length + 1 : 2
    while (patterns.value.some(p => p.name === `${base} ${n}`)) n++
    return `${base} ${n}`
  }

  return {
    pattern,
    create: () => add(nextName()),
    duplicate: () => pattern.value && add(nextName(pattern.value.name), pattern.value.id),
    renameCurrent() {
      const name = pattern.value && window.prompt('Neuer Name für das Pattern', pattern.value.name)
      if (name?.trim()) rename(current.value, name.trim())
    },
    removeCurrent() {
      if (patterns.value.length > 1 && pattern.value && window.confirm(`„${pattern.value.name}“ mit allen Noten löschen? Es verschwindet auch aus dem Song.`)) remove(current.value)
    },
  }
}
