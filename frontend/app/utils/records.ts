// Small helpers for the room state, which keeps notes and suggestions as records by key.

// The record without the entries that do not pass keep.
export function without<T>(record: Record<string, T>, keep: (key: string, value: T) => boolean) {
  return Object.fromEntries(Object.entries(record).filter(([key, value]) => keep(key, value)))
}

// Only the part of a room-wide record that belongs to one pattern, keyed without the pattern.
export function inPattern<T>(record: Record<string, T>, patternId: string) {
  const prefix = `${patternId}:`
  return Object.fromEntries(Object.entries(record).filter(([key]) => key.startsWith(prefix)).map(([key, value]) => [key.slice(prefix.length), value]))
}
