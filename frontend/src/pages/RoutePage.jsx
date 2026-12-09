import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { api, USE_MOCKS } from '../api/index.js'
import Icon from '../components/Icon.jsx'
import { RouteBadge } from '../components/Chips.jsx'
import RouteMap from '../components/RouteMap.jsx'
import { ApproximateNote, Attribution, ZoomButtons } from '../components/MapControls.jsx'
import { BusRow } from '../components/RouteCards.jsx'
import { CardSkeletons, EmptyState, ErrorState } from '../components/States.jsx'
import { POLL_MS } from '../hooks/useNetwork.js'
import { useAsync } from '../hooks/useAsync.js'
import { useSavedRoutes } from '../hooks/useSavedRoutes.js'
import { syncClock, timeAgo } from '../lib/clock.js'
import { LEVELS } from '../lib/crowd.js'
import { bestBus, freshBuses } from '../lib/routes.js'

// Box colours for the "most space" card. Same level colours as everywhere else.
const TONES = {
  empty: { box: 'border-green-200 bg-green-50', icon: 'bg-green-700', title: 'text-green-900', sub: 'text-green-800' },
  half: { box: 'border-yellow-200 bg-yellow-50', icon: 'bg-yellow-700', title: 'text-yellow-900', sub: 'text-yellow-800' },
  full: { box: 'border-orange-200 bg-orange-50', icon: 'bg-orange-700', title: 'text-orange-900', sub: 'text-orange-800' },
  overloaded: { box: 'border-red-200 bg-red-50', icon: 'bg-red-700', title: 'text-red-900', sub: 'text-red-800' },
}

function Highlight({ route }) {
  const best = bestBus(route)
  if (!best) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-500 text-white">
          <Icon name="clock" size={22} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-bold text-slate-900">No recent updates</div>
          <div className="mt-0.5 text-xs text-slate-700">No bus has reported in the last 30 min.</div>
        </div>
      </div>
    )
  }
  const level = best.status.level
  const tone = TONES[level]
  const several = freshBuses(route).length > 1
  return (
    <div className={`flex items-center gap-3 rounded-2xl border p-3 ${tone.box}`}>
      <div className={`flex h-10 w-10 items-center justify-center rounded-xl text-white ${tone.icon}`}>
        <Icon name="check" size={22} stroke={2.2} />
      </div>
      <div className="min-w-0 flex-1">
        <div className={`text-[15px] font-bold ${tone.title}`}>
          {several ? `${best.code} has the most space` : `${best.code} is ${LEVELS[level].label.toLowerCase()}`}
        </div>
        <div className={`mt-0.5 text-xs ${tone.sub}`}>
          Reported {LEVELS[level].label} by the conductor {timeAgo(best.status.updatedAt)}
        </div>
      </div>
    </div>
  )
}

export default function RoutePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const [map, setMap] = useState(null)
  const { isSaved, toggle } = useSavedRoutes()

  const { data: route, error, loading, reload } = useAsync(
    async () => {
      const r = await api.getRoute(id)
      syncClock(r.serverTime)
      return r
    },
    [id],
    { refreshMs: POLL_MS },
  )

  const goBack = () => (location.key !== 'default' ? navigate(-1) : navigate('/'))

  // Fresh buses first, least crowded first; outdated ones at the end.
  const buses = route
    ? [...route.buses].sort((a, b) => {
        const fa = a.status && !a.status.outdated
        const fb = b.status && !b.status.outdated
        if (fa !== fb) return fa ? -1 : 1
        return (fa ? LEVELS[a.status.level].rank : 0) - (fb ? LEVELS[b.status.level].rank : 0)
      })
    : []

  const saved = route ? isSaved(route.id) : false

  return (
    <div className="relative min-h-0 flex-1 bg-map">
      <div className="absolute inset-x-0 top-0 h-[52%]">
        {route && (
          <RouteMap
            routes={[route]}
            activeRouteId={route.id}
            stopMode="numbered"
            fitKey={route.id}
            paddingTopLeft={[40, 125]}
            paddingBottomRight={[40, 70]}
            onReady={setMap}
            label={`Map of route ${route.code}, ${route.origin} to ${route.destination}`}
          />
        )}
      </div>

      <div className="absolute inset-x-3 top-4 z-[1000] flex items-center gap-2.5">
        <button
          type="button"
          onClick={goBack}
          aria-label="Back"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white shadow-[0_4px_14px_rgba(15,23,42,0.16)]"
        >
          <Icon name="back" size={22} />
        </button>
        {route && (
          <div className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-full bg-white py-0 pl-1.5 pr-3.5 shadow-[0_4px_14px_rgba(15,23,42,0.16)]">
            <RouteBadge code={route.code} size={32} />
            <h1 className="truncate text-[15px] font-bold">
              {route.origin} to {route.destination}
            </h1>
          </div>
        )}
      </div>

      {route && (
        <>
          <ApproximateNote className="absolute left-3 top-[72px] z-[1000] max-w-[calc(100%-84px)]" />
          <ZoomButtons map={map} className="absolute right-3 top-[72px] z-[1000]" />
          <Attribution className="absolute right-2 top-[calc(46%-24px)] z-[1000]" />
        </>
      )}

      <section
        aria-label="Route details"
        className="absolute inset-x-0 bottom-0 top-[46%] z-[1000] flex flex-col gap-3 rounded-t-[28px] bg-white px-4 pb-5 pt-2.5 shadow-[0_-10px_30px_rgba(15,23,42,0.16)]"
      >
        <div aria-hidden="true" className="mx-auto h-[5px] w-10 shrink-0 rounded-full bg-slate-300" />

        {loading && <CardSkeletons count={3} />}
        {!loading && error && <ErrorState error={error} onRetry={reload} />}

        {route && (
          <>
            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
              <Highlight route={route} />
              {route.stops?.length > 0 && (
  <div className="rounded-2xl border border-slate-200 p-3">
    <h2 className="mb-3 font-display text-[17px] font-bold">
      Stops on this route
    </h2>

    <div className="space-y-3">
      {route.stops.map((stop, index) => (
        <div key={stop.id || index} className="flex items-center gap-3">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
            {index + 1}
          </div>
          <span className="text-sm font-medium text-slate-800">
            {stop.name}
          </span>
        </div>
      ))}
    </div>
  </div>
)}
              <div className="flex items-center justify-between">
                <h2 className="font-display text-[17px] font-bold">Buses on this route</h2>
                {USE_MOCKS && <span className="text-xs text-slate-600">Demo data</span>}
              </div>
              {buses.length === 0 ? (
                <EmptyState icon="bus" title="No buses on this route yet">
                  An admin has not assigned any buses to it.
                </EmptyState>
              ) : (
                buses.map((bus, i) => <BusRow key={bus.id} bus={bus} index={i} />)
              )}
              <Link to="/search" className="self-start text-sm font-semibold text-blue-700">
                Looking for another route? Find a route
              </Link>
            </div>

            <div className="shrink-0">
              <button
                type="button"
                aria-pressed={saved}
                onClick={() => toggle(route.id)}
                className={`flex h-[54px] w-full items-center justify-center gap-2 rounded-2xl text-base font-bold ${
                  saved
                    ? 'border-2 border-blue-700 bg-blue-50 text-blue-700'
                    : 'bg-blue-700 text-white shadow-[0_8px_18px_rgba(29,78,216,0.32)]'
                }`}
              >
                <Icon name="bookmark" size={20} stroke={2.4} />
                {saved ? 'Saved on this device' : 'Save this route'}
              </button>
              <p className="mt-2 text-center text-xs text-slate-600">
                Crowding is updated by verified conductors only.
              </p>
            </div>
          </>
        )}
      </section>
    </div>
  )
}
