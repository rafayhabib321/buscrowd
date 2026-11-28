// The four crowd levels. Colours come from the UI mockup.
// `color` is used for pins and bars, `text`/`bg` for labels and pills.
export const LEVEL_ORDER = ['empty', 'half', 'full', 'overloaded']

export const LEVELS = {
  empty: {
    key: 'empty',
    label: 'Empty',
    hint: 'Plenty of space',
    bars: 1,
    rank: 0,
    color: '#15803D',
    text: 'text-green-800',
    bg: 'bg-green-100',
  },
  half: {
    key: 'half',
    label: 'Half full',
    hint: 'Some seats taken',
    bars: 2,
    rank: 1,
    color: '#A16207',
    text: 'text-yellow-800',
    bg: 'bg-yellow-100',
  },
  full: {
    key: 'full',
    label: 'Full',
    hint: 'Standing room only',
    bars: 3,
    rank: 2,
    color: '#C2410C',
    text: 'text-orange-800',
    bg: 'bg-orange-100',
  },
  overloaded: {
    key: 'overloaded',
    label: 'Overloaded',
    hint: 'Very crowded',
    bars: 4,
    rank: 3,
    color: '#B91C1C',
    text: 'text-red-800',
    bg: 'bg-red-100',
  },
}

export const OUTDATED_COLOR = '#64748B'

export const isLevel = (value) => Object.hasOwn(LEVELS, value)
