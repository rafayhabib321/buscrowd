import { Link } from 'react-router-dom'
import Icon from './Icon.jsx'
import { CrowdLabel } from './CrowdBars.jsx'
import { DirectionChip, RouteBadge, SourceNote } from './Chips.jsx'
import { timeAgo } from '../lib/clock.js'
import { isFresh } from '../lib/routes.js'

const routeTitle = (route) => `${route.origin} to ${route.destination}`

// Mini tile for one bus inside a route card.
function BusTile({ bus }) {
  return (
    <div className="min-w-0 flex-1 rounded-xl bg-slate-100 px-2.5 py-2">
      <div className="truncate text-[11px] text-slate-600">
        {bus.code} · {timeAgo(bus.status.updatedAt)}
      </div>
      <div className="text-[11px] font-semibold text-blue-900">{bus.direction}</div>
      <CrowdLabel level={bus.status.level} className="mt-0.5" />
    </div>
  )
}

/**
 * Route card on the passenger home and saved screens.
 * Three looks, like the mockup: several fresh buses (tiles), one bus (compact row),
 * or no recent update (dashed "Outdated").
 *
 * index:   position in the list, used to stagger the entrance animation
 * onHover: called with the route id on hover/focus and with null on leave,
 *          so the map can highlight this route
 */
export function RouteCard({ route, buses, bestPick = false, primary = false, index = 0, onHover }) {
  const fresh = buses.filter(isFresh)
  const to = `/routes/${route.id}`
  const motion = {
    style: { '--i': index },
    onMouseEnter: onHover ? () => onHover(route.id) : undefined,
    onMouseLeave: onHover ? () => onHover(null) : undefined,
    onFocus: onHover ? () => onHover(route.id) : undefined,
    onBlur: onHover ? () => onHover(null) : undefined,
  }

  if (fresh.length === 0) {
    return (
      <Link
        to={to}
        {...motion}
        className="rise lift flex items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white p-3"
      >
        <RouteBadge code={route.code} tone="stale" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-base font-bold">{routeTitle(route)}</div>
          <div className="mt-0.5 text-xs text-slate-600">No update in the last 30 min</div>
        </div>
        <CrowdLabel outdated />
      </Link>
    )
  }

  if (fresh.length === 1) {
    const bus = fresh[0]
    return (
      <Link
        to={to}
        {...motion}
        className="rise lift flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3"
      >
        <RouteBadge code={route.code} tone={primary ? 'brand' : 'muted'} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-base font-bold">{routeTitle(route)}</div>
          <div className="mt-0.5 text-xs text-slate-600">
            {bus.code} · {timeAgo(bus.status.updatedAt)}
          </div>
          <div className="mt-0.5 text-xs font-semibold text-blue-900">{bus.direction}</div>
        </div>
        <div className="flex flex-col items-end gap-1">
          {bestPick && <BestPick />}
          <CrowdLabel level={bus.status.level} />
        </div>
      </Link>
    )
  }

  return (
    <Link
      to={to}
      {...motion}
      className="rise lift flex flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-3"
    >
      <div className="flex items-center gap-3">
        <RouteBadge code={route.code} tone={primary ? 'brand' : 'muted'} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-base font-bold">{routeTitle(route)}</div>
          <div className="mt-0.5 text-xs text-slate-600">
            {fresh.length} buses reporting · {route.stops.length} stops
          </div>
        </div>
        {bestPick && <BestPick />}
      </div>
      <div className="flex gap-2">
        {fresh.slice(0, 2).map((bus) => (
          <BusTile key={bus.id} bus={bus} />
        ))}
      </div>
      {fresh.length > 2 && <div className="text-xs font-semibold text-blue-700">+{fresh.length - 2} more buses</div>}
    </Link>
  )
}

function BestPick() {
  return (
    <span className="rounded-full bg-green-100 px-2 py-1 text-[11px] font-bold text-green-800">Best pick</span>
  )
}

// Larger bus row on the route screen.
export function BusRow({ bus, index = 0 }) {
  const status = bus.status
  return (
    <div
      style={{ '--i': index }}
      className="rise flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-3.5 py-3"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
        <Icon name="bus" size={22} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[15px] font-bold">{bus.code}</span>
          <DirectionChip direction={bus.direction} />
        </div>
        <div className="mt-0.5">
          {status ? (
            <SourceNote>
              Conductor · near {status.nearStop.name} · {timeAgo(status.updatedAt)}
            </SourceNote>
          ) : (
            <span className="text-xs text-slate-600">No update yet</span>
          )}
        </div>
      </div>
      {status ? <CrowdLabel level={status.level} outdated={status.outdated} /> : <CrowdLabel outdated />}
    </div>
  )
}
