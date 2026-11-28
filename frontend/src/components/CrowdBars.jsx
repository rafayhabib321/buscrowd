import { LEVELS } from '../lib/crowd.js'

const BAR_SCALE = [0.4, 0.6, 0.8, 1]

// Four small bars: how many are filled shows the crowd level.
// Shape (not only colour) carries the meaning, so it works for colour-blind users too.
export function CrowdBars({ level, height = 15, width = 4, color }) {
  const cfg = LEVELS[level]
  return (
    <span aria-hidden="true" className="flex items-end gap-0.5" style={{ height }}>
      {BAR_SCALE.map((scale, i) => (
        <span
          key={i}
          className="bar-grow"
          style={{
            animationDelay: `${i * 60}ms`,
            width,
            height: Math.round(height * scale),
            borderRadius: 1,
            background: i < cfg.bars ? (color ?? cfg.color) : 'rgba(15,23,42,0.16)',
          }}
        />
      ))}
    </span>
  )
}

// "▂▄ Half full" or an "Outdated" pill when the update is older than 30 minutes.
export function CrowdLabel({ level, outdated = false, size = 'md', className = '' }) {
  if (outdated) {
    return (
      <span
        className={`rounded-full bg-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 ${className}`}
      >
        Outdated
      </span>
    )
  }
  const cfg = LEVELS[level]
  const textSize = size === 'sm' ? 'text-[13px]' : 'text-sm'
  return (
    <span className={`flex items-center gap-1.5 font-bold ${textSize} ${cfg.text} ${className}`}>
      <CrowdBars level={level} height={size === 'sm' ? 14 : 15} />
      {cfg.label}
    </span>
  )
}

// Filled pill version, used in admin tables.
export function CrowdPill({ level, className = '' }) {
  const cfg = LEVELS[level]
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${cfg.bg} ${cfg.text} ${className}`}>
      {cfg.label}
    </span>
  )
}
