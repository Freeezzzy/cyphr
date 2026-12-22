// Every person in a room has one color, by the order they joined (colorIndex).
// The colors are CSS variables (see tailwind.css), so they can be tuned in one place.
// More than four people: the rest share a neutral outline and are told apart by their initials.
const PERSON_COLORS = ['var(--person-0)', 'var(--person-1)', 'var(--person-2)', 'var(--person-3)']

export function personColor(colorIndex: number) {
  return PERSON_COLORS[colorIndex] ?? 'var(--text)'
}

// Initials, because colors alone are not enough (color blindness, more than four people).
export function initials(name: string) {
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts.at(-1)![0] : '')).toUpperCase()
}
