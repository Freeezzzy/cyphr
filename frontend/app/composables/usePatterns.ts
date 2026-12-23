import type { LiveMessage } from '~/types/live'
import type { Cell, Pattern } from '~/types/room'

type PatternMessage = Extract<LiveMessage, { type: 'snapshot' | 'pattern' | 'pattern-removed' | 'cell' }>

export const DEFAULT_STEPS = 16
export const MAX_BARS = 16

// The patterns of the room, the length and lock of every track in each of them, and which
// pattern I am working on. That choice is mine alone; the others only see where I am.
// Patterns, lengths and locks are decided by the server: commands go out, and everyone,
// me included, applies what comes back.
export function usePatterns() {
  const patterns = useState<Pattern[]>('patterns', () => [])
  // By `${patternId}:${trackId}`; a missing cell means 16 steps, locked.
  const cells = useState<Record<string, Cell>>('cells', () => ({}))
  const current = useState('currentPattern', () => '')
  const { send } = useLive()

  function cellOf(patternId: string, trackId: string): Cell {
    return cells.value[`${patternId}:${trackId}`] ?? { patternId, trackId, steps: DEFAULT_STEPS, locked: true }
  }

  function setCell(cell: Cell) {
    cells.value = { ...cells.value, [`${cell.patternId}:${cell.trackId}`]: cell }
  }

  function receive(message: PatternMessage) {
    switch (message.type) {
      case 'snapshot':
        patterns.value = message.patterns
        cells.value = Object.fromEntries(message.cells.map(cell => [`${cell.patternId}:${cell.trackId}`, cell]))
        // After a reconnect I stay where I was, if that pattern still exists.
        return select(patterns.value.some(p => p.id === current.value) ? current.value : patterns.value[0]?.id ?? '')
      case 'pattern':
        patterns.value = patterns.value.some(p => p.id === message.pattern.id)
          ? patterns.value.map(p => (p.id === message.pattern.id ? message.pattern : p))
          : [...patterns.value, message.pattern]
        message.cells?.forEach(setCell)
        return
      case 'pattern-removed':
        patterns.value = patterns.value.filter(p => p.id !== message.patternId)
        cells.value = Object.fromEntries(Object.entries(cells.value).filter(([key]) => !key.startsWith(`${message.patternId}:`)))
        if (current.value === message.patternId) select(patterns.value[0]?.id ?? '')
        return
      case 'cell': return setCell(message.cell)
    }
  }

  // The others see in the pattern picker who works where.
  function select(patternId: string) {
    current.value = patternId
    if (patternId) send({ type: 'view', patternId })
  }

  // A new pattern, or a copy of one, is shown to me right away once the server has it.
  function add(name: string, copyOf?: string) {
    const id = crypto.randomUUID()
    send({ type: 'pattern-add', pattern: { id, name }, copyOf })
    const stop = watch(patterns, (list) => {
      if (!list.some(p => p.id === id)) return
      select(id)
      stop()
    })
  }

  return {
    patterns: readonly(patterns),
    current: readonly(current),
    cellOf,
    receive,
    select,
    add,
    rename: (patternId: string, name: string) => send({ type: 'pattern-change', patternId, name }),
    // null = as long as the notes in it.
    setBars: (patternId: string, bars: number | null) => send({ type: 'pattern-change', patternId, bars }),
    remove: (patternId: string) => send({ type: 'pattern-delete', patternId }),
    setSteps: (trackId: string, steps: number) => send({ type: 'steps', patternId: current.value, trackId, steps }),
    // Without trackId: all of my tracks in the pattern.
    setLocked: (locked: boolean, trackId?: string) => send({ type: 'lock', patternId: current.value, trackId, locked }),
    reset: () => {
      patterns.value = []
      cells.value = {}
    },
  }
}
