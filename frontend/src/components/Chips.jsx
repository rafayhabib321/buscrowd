import Icon from './Icon.jsx'

// "Towards Malir" tag. Every bus shows its direction.
export function DirectionChip({ direction, className = '' }) {
  if (!direction) return null
  return (
    <span
      className={`rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-900 ${className}`}
    >
      {direction}
    </span>
  )
}

// Square route code, e.g. "R1".
export function RouteBadge({ code, tone = 'brand', size = 42 }) {
  const tones = {
    brand: 'bg-blue-700 text-white',
    muted: 'bg-slate-500 text-white',
    stale: 'bg-slate-200 text-slate-700',
  }
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-xl font-bold ${tones[tone]}`}
      style={{ width: size, height: size, fontSize: size > 38 ? 15 : 13 }}
    >
      {code}
    </div>
  )
}

// Small verified marker shown next to conductor-sourced info.
export function SourceNote({ children }) {
  return (
    <span className="flex items-center gap-1.5 text-xs text-slate-600">
      <Icon name="shield" size={13} stroke={2.2} className="text-green-700" />
      {children}
    </span>
  )
}
