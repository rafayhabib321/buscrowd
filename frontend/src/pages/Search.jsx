import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, USE_MOCKS } from '../api/index.js'
import Icon from '../components/Icon.jsx'
import { RouteBadge } from '../components/Chips.jsx'
import { CrowdLabel } from '../components/CrowdBars.jsx'
import { CardSkeletons, EmptyState, ErrorState } from '../components/States.jsx'
import { useAsync } from '../hooks/useAsync.js'
import { minutesSince, timeAgo } from '../lib/clock.js'
import { LEVELS } from '../lib/crowd.js'

const CHIPS = [
  { id: 'least', label: 'Least crowded' },
  { id: 'recent', label: 'Updated < 10 min' },
]

const isFresh = (b) => !b.outdated
const bestRank = (result) => {
  const fresh = result.buses.filter(isFresh)
  return fresh.length ? Math.min(...fresh.map((b) => LEVELS[b.level].rank)) : 99
}

function ResultCard({ result, bestPick, from, to, index = 0 }) {
  const fresh = result.buses.filter(isFresh)
  const { route } = result

  if (fresh.length === 0) {
    return (
      <Link
        to={`/routes/${route.id}`}
        style={{ '--i': index }}
        className="rise lift flex items-center gap-3 rounded-[18px] border border-dashed border-slate-300 bg-white p-3"
      >
        <RouteBadge code={route.code} tone="stale" />
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-bold">Direct · {result.stopsBetween} stops</div>
          <div className="mt-0.5 text-xs text-slate-600">No update in the last 30 min</div>
        </div>
        <CrowdLabel outdated />
      </Link>
    )
  }

  return (
    <div
      style={{ '--i': index }}
      className="rise flex flex-col gap-2 rounded-[18px] border border-slate-200 bg-white p-3"
    >
      <div className="flex items-center gap-3">
        <RouteBadge code={route.code} tone={bestPick ? 'brand' : 'muted'} />
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-bold">Direct · {result.stopsBetween} stops</div>
          <div className="mt-0.5 text-xs text-slate-600">
            {fresh.length} {fresh.length === 1 ? 'bus' : 'buses'} reporting
          </div>
        </div>
        {bestPick && (
          <span className="rounded-full bg-green-100 px-2 py-1 text-[11px] font-bold text-green-800">Best pick</span>
        )}
      </div>
      {fresh.map((bus) => (
        <div key={bus.id} className="flex min-h-[46px] items-center gap-2.5 rounded-xl bg-slate-100 px-2.5 py-2">
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-bold">
              {bus.code} <span className="font-semibold text-blue-900">· {route.headsign}</span>
            </div>
            <div className="text-[11px] text-slate-600">
              Conductor · near {bus.nearStop} · {timeAgo(bus.updatedAt)}
            </div>
          </div>
          <CrowdLabel level={bus.level} size="sm" />
        </div>
      ))}
      <Link
        to={`/routes/${route.id}`}
        aria-label={`View route ${route.code} on the map, ${from} to ${to}`}
        className="flex h-11 items-center justify-center gap-2 rounded-xl border border-blue-700 text-sm font-bold text-blue-700"
      >
        <Icon name="map" size={18} />
        View on map
      </Link>
    </div>
  )
}

export default function Search() {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [query, setQuery] = useState(null) // the From/To pair that was actually searched
  const [chip, setChip] = useState(null)

  const stops = useAsync(() => api.getStops(), [])

  // Search a moment after typing stops, as soon as both boxes are filled.
  useEffect(() => {
    const f = from.trim()
    const t = to.trim()
    const timer = setTimeout(() => setQuery(f && t ? { from: f, to: t } : null), f && t ? 350 : 0)
    return () => clearTimeout(timer)
  }, [from, to])

  const search = useAsync(
    () => (query ? api.search(query.from, query.to) : Promise.resolve(null)),
    [query?.from, query?.to],
  )

  const results = useMemo(() => {
    let list = search.data?.results ?? []
    if (chip === 'recent') {
      list = list
        .map((r) => ({ ...r, buses: r.buses.filter((b) => isFresh(b) && minutesSince(b.updatedAt) <= 10) }))
        .filter((r) => r.buses.length > 0)
    }
    if (chip === 'least') {
      list = list.filter((r) => r.buses.some(isFresh)).sort((a, b) => bestRank(a) - bestRank(b))
    }
    return list
  }, [search.data, chip])

  const bestPickId = useMemo(() => {
    const withFresh = results.filter((r) => bestRank(r) < 99)
    if (withFresh.length < 2) return null
    const top = withFresh.reduce((a, b) => (bestRank(b) < bestRank(a) ? b : a))
    return bestRank(top) <= 1 ? top.route.id : null
  }, [results])

  return (
    <>
      <div className="flex shrink-0 items-center gap-2 px-2 pb-2 pt-4">
        <Link to="/" aria-label="Back" className="flex h-11 w-11 items-center justify-center">
          <Icon name="back" size={24} />
        </Link>
        <h1 className="font-display text-lg font-bold">Find a route</h1>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pb-6">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            setQuery(from.trim() && to.trim() ? { from: from.trim(), to: to.trim() } : null)
          }}
          className="mx-4 flex items-stretch gap-3 rounded-[20px] bg-white py-3 pl-4 pr-3 shadow-[0_8px_22px_rgba(15,23,42,0.08)]"
        >
          <div aria-hidden="true" className="flex flex-col items-center py-[18px]">
            <span className="h-3 w-3 rounded-full border-[3px] border-blue-700" />
            <span className="my-1 w-0 flex-1 border-l-2 border-dotted border-slate-400" />
            <span className="h-3 w-3 rounded-[3px] bg-blue-700" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <label className="flex flex-col gap-0.5 border-b border-slate-200 pb-2 text-[11px] font-semibold text-slate-600">
              From
              <input
                type="text"
                list="stop-names"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                placeholder="Start stop, e.g. Saddar"
                autoComplete="off"
                className="h-7 bg-transparent text-base font-semibold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-500"
              />
            </label>
            <label className="flex flex-col gap-0.5 pt-2 text-[11px] font-semibold text-slate-600">
              To
              <input
                type="text"
                list="stop-names"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                placeholder="Destination stop, e.g. Malir"
                autoComplete="off"
                className="h-7 bg-transparent text-base font-semibold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-500"
              />
            </label>
          </div>
          <button
            type="button"
            aria-label="Swap From and To"
            onClick={() => {
              setFrom(to)
              setTo(from)
            }}
            className="flex h-11 w-11 shrink-0 items-center justify-center self-center rounded-full border border-slate-300 bg-white text-blue-700"
          >
            <Icon name="swap" />
          </button>
          <button type="submit" className="sr-only">
            Search
          </button>
          <datalist id="stop-names">
            {(stops.data?.stops ?? []).map((s) => (
              <option key={s.id} value={s.name} />
            ))}
          </datalist>
        </form>

        <div className="flex gap-2 px-4 pt-3">
          {CHIPS.map((c) => {
            const on = chip === c.id
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                onClick={() => setChip(on ? null : c.id)}
                className={`h-10 rounded-full border px-3.5 text-[13px] font-semibold ${
                  on ? 'border-blue-700 bg-blue-700 text-white' : 'border-slate-300 bg-white text-slate-900'
                }`}
              >
                {c.label}
              </button>
            )
          })}
        </div>

        <div className="flex flex-col gap-3 px-4 pt-3.5">
          {!query && (
            <EmptyState icon="route" title="Where to?">
              Enter the stop you start from and the stop you are going to. We will show direct routes and how
              crowded each bus is.
            </EmptyState>
          )}

          {query && search.loading && <CardSkeletons count={2} />}
          {query && !search.loading && search.error && <ErrorState error={search.error} onRetry={search.reload} />}

          {query && !search.loading && !search.error && (
            <>
              <div className="flex items-baseline justify-between">
                <h2 className="font-display text-[17px] font-bold">
                  {results.length} {results.length === 1 ? 'route' : 'routes'} from {query.from} to {query.to}
                </h2>
                {USE_MOCKS && <span className="text-xs text-slate-600">Demo data</span>}
              </div>
              {results.length === 0 ? (
                <EmptyState icon="search" title="No direct route found">
                  {chip
                    ? 'No route matches this filter. Turn the filter off to see all routes.'
                    : 'Check the stop names, or look for a route by number on the Routes tab.'}
                </EmptyState>
              ) : (
                results.map((r, i) => (
                  <ResultCard
                    key={r.route.id}
                    index={i}
                    result={r}
                    bestPick={r.route.id === bestPickId}
                    from={query.from}
                    to={query.to}
                  />
                ))
              )}
            </>
          )}
        </div>
      </div>
    </>
  )
}
