import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/index.js'
import BottomNav from '../components/BottomNav.jsx'
import Icon from '../components/Icon.jsx'
import { RouteBadge } from '../components/Chips.jsx'
import { CardSkeletons, EmptyState, ErrorState } from '../components/States.jsx'
import { useAsync } from '../hooks/useAsync.js'

// All routes. Searching here asks the server (GET /api/routes?q=), by route code or stop name.
export default function Routes() {
  const [text, setText] = useState('')
  const [q, setQ] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setQ(text.trim()), 300)
    return () => clearTimeout(timer)
  }, [text])

  const { data, error, loading, reload } = useAsync(() => api.getRoutes(q), [q])
  const routes = (data?.routes ?? []).filter((r) => r.active)

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col">
        <header className="shrink-0 px-4 pb-3 pt-5">
          <h1 className="font-display text-2xl font-bold tracking-tight">Routes</h1>
          <div className="mt-3 flex h-[52px] items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-4">
            <Icon name="search" className="text-blue-700" />
            <input
              type="search"
              value={text}
              onChange={(e) => setText(e.target.value)}
              aria-label="Search by route number or stop name"
              placeholder="Route number or stop name"
              className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-slate-500"
            />
          </div>
          <Link
            to="/search"
            className="mt-3 flex h-12 items-center justify-between rounded-2xl bg-blue-50 px-4 text-sm font-bold text-blue-800"
          >
            <span className="flex items-center gap-2">
              <Icon name="swap" size={18} />
              Find a route From → To
            </span>
            <Icon name="chevron" size={18} />
          </Link>
        </header>

        <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-4 pb-4">
          {loading && <CardSkeletons count={5} />}
          {!loading && error && <ErrorState error={error} onRetry={reload} />}
          {!loading && !error && routes.length === 0 && (
            <EmptyState title={q ? `No routes match “${q}”` : 'No routes yet'}>
              {q ? 'Try a route number or a stop name, like R1 or Saddar.' : 'An admin has not added any routes.'}
            </EmptyState>
          )}
          {!loading &&
            !error &&
            routes.map((r, i) => (
              <Link
                key={r.id}
                to={`/routes/${r.id}`}
                style={{ '--i': i }}
                className="rise lift flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3"
              >
                <RouteBadge code={r.code} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-base font-bold">
                    {r.origin} to {r.destination}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-600">
                    {r.headsign} · {r.stopCount} stops · {r.busCount} {r.busCount === 1 ? 'bus' : 'buses'}
                  </div>
                </div>
                <Icon name="chevron" className="text-slate-400" />
              </Link>
            ))}
        </div>
      </div>
      <BottomNav />
    </>
  )
}
