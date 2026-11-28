import { useMemo } from 'react'

// Small schematic strip of a route (used on the conductor screens, like the
// mockup's mini map). Stops are spaced evenly; the bus sits at the chosen stop.
export default function RouteStrip({ stops, nearStopId, height = 76, label }) {
  const geometry = useMemo(() => {
    const n = stops.length
    const width = 350
    const left = 20
    const right = width - 20
    const mid = height * 0.55
    return stops.map((stop, i) => ({
      stop,
      x: n === 1 ? width / 2 : left + (i * (right - left)) / (n - 1),
      y: mid + Math.sin(i * 1.15) * (height * 0.14),
    }))
  }, [stops, height])

  if (stops.length === 0) return null
  const path = geometry.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
  const here = geometry.find((p) => p.stop.id === nearStopId)

  return (
    <svg
      role="img"
      aria-label={label ?? 'Your route and the stop your bus is near'}
      viewBox={`0 0 350 ${height}`}
      className="block w-full rounded-[14px]"
      style={{ height }}
    >
      <rect width="350" height={height} fill="#EEF2F7" />
      <path d={path} stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d={path} stroke="#1D4ED8" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {geometry.map((p, i) => {
        const end = i === geometry.length - 1
        return (
          <circle
            key={p.stop.id + i}
            cx={p.x}
            cy={p.y}
            r={end ? 6 : 5}
            fill={end ? '#1D4ED8' : '#FFFFFF'}
            stroke={end ? '#FFFFFF' : '#1D4ED8'}
            strokeWidth="3"
          />
        )
      })}
      {here && (
        <g transform={`translate(${Math.min(Math.max(here.x, 62), 288)} ${here.y - 8})`}>
          <rect x="-58" y="-24" width="116" height="20" rx="8" fill="#1D4ED8" stroke="#FFFFFF" strokeWidth="2" />
          <text x="0" y="-10" fontSize="11" fontWeight="700" fill="#FFFFFF" textAnchor="middle" fontFamily="Inter, sans-serif">
            You · {here.stop.name.length > 14 ? `${here.stop.name.slice(0, 13)}…` : here.stop.name}
          </text>
        </g>
      )}
    </svg>
  )
}
