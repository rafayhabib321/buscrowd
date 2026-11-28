import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import BottomNav from '../components/BottomNav.jsx'
import Icon from '../components/Icon.jsx'
import { LogoMark, Wordmark } from '../components/Logo.jsx'
import RouteMap from '../components/RouteMap.jsx'
import { Attribution, ZoomButtons } from '../components/MapControls.jsx'
import { RouteCard } from '../components/RouteCards.jsx'
import { CardSkeletons, EmptyState, ErrorState } from '../components/States.jsx'
import { USE_MOCKS } from '../api/index.js'
import { useNetwork } from '../hooks/useNetwork.js'
import { LEVELS } from '../lib/crowd.js'
import { bestBus, freshBuses, matchRoute, nearestStopKm } from '../lib/routes.js'

const FILTERS = [
  { id: 'all', label: 'All routes' },
  { id: 'least', label: 'Least crowded' },
  { id: 'recent', label: 'Updated < 10 min' },
]

const LEGEND = [
  { level: 'empty', label: 'Empty' },
  { level: 'half', label: 'Half' },
  { level: 'full', label: 'Full' },
  { level: 'overloaded', label: 'Over' },
]

const rankOf = (bus) => (bus ? LEVELS[bus.status.level].rank : 99)
const floatingShadow = 'shadow-[0_4px_14px_rgba(15,23,42,0.14)]'

// The routes panel can rest in three places: just the handle (peek), about half
// the screen (half), or almost full height (full). Dragging snaps to the nearest one.
const FULL_TOP = 256 // px from the top of the map area, just under the filters, legend and locate button
const PEEK_VISIBLE = 150 // px of the panel still showing in "peek"
const SNAPS = ['peek', 'half', 'full']
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n))

export default function Home() {
  const { data, error, loading, reload } = useNetwork()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [map, setMap] = useState(null)
  const [userPos, setUserPos] = useState(null)
  const [flyTarget, setFlyTarget] = useState(null)
  const [message, setMessage] = useState('')
  const [hoverId, setHoverId] = useState(null)

  // --- draggable panel ---
  const area = useRef(null)
  const dragRef = useRef(null)
  const [areaHeight, setAreaHeight] = useState(() =>
    Math.max(520, (typeof window === 'undefined' ? 800 : window.innerHeight) - 76),
  )
  const [snap, setSnap] = useState('half')
  const [dragTop, setDragTop] = useState(null) // panel top in px while a finger/mouse is dragging

  useEffect(() => {
    const el = area.current
    if (!el) return undefined
    const observer = new ResizeObserver(() => setAreaHeight(el.clientHeight))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const tops = useMemo(
    () => ({ full: Math.min(FULL_TOP, areaHeight * 0.42), half: areaHeight * 0.54, peek: areaHeight - PEEK_VISIBLE }),
    [areaHeight],
  )
  const panelTop = dragTop ?? tops[snap]

  function onHandleDown(e) {
    dragRef.current = {
      startY: e.clientY,
      startTop: tops[snap],
      top: tops[snap],
      lastY: e.clientY,
      lastT: performance.now(),
      velocity: 0,
      moved: false,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    setDragTop(tops[snap])
  }

  function onHandleMove(e) {
    const d = dragRef.current
    if (!d) return
    const dy = e.clientY - d.startY
    if (Math.abs(dy) > 4) d.moved = true
    const t = performance.now()
    d.velocity = (e.clientY - d.lastY) / Math.max(1, t - d.lastT)
    d.lastY = e.clientY
    d.lastT = t
    d.top = clamp(d.startTop + dy, tops.full, tops.peek)
    setDragTop(d.top)
  }

  function onHandleUp(e, cancelled = false) {
    const d = dragRef.current
    dragRef.current = null
    if (!d) return
    e.currentTarget.releasePointerCapture?.(e.pointerId)
    if (!d.moved) {
      if (!cancelled) setSnap((s) => (s === 'half' ? 'full' : 'half')) // a tap toggles
    } else {
      // Throwing the panel up or down carries it a bit further than where the finger stopped.
      const projected = d.top + d.velocity * 160
      setSnap(SNAPS.reduce((best, k) => (Math.abs(tops[k] - projected) < Math.abs(tops[best] - projected) ? k : best), 'half'))
    }
    setDragTop(null)
  }

  // Keyboard: Enter / Space on the handle button moves between half and full.
  function onHandleClick(e) {
    if (e.detail === 0) setSnap((s) => (s === 'half' ? 'full' : 'half'))
  }

  useEffect(() => {
    if (!message) return undefined
    const timer = setTimeout(() => setMessage(''), 4000)
    return () => clearTimeout(timer)
  }, [message])

  // Apply search + filter. "Least crowded" and "Updated < 10 min" only keep
  // buses with a fresh report, so old data never looks current.
  const routes = useMemo(() => {
    let list = (data ?? [])
      .filter((r) => matchRoute(r, query))
      .map((r) => {
        if (filter === 'least') {
          return { ...r, buses: [...freshBuses(r)].sort((a, b) => rankOf(a) - rankOf(b)) }
        }
        if (filter === 'recent') return { ...r, buses: freshBuses(r, 10) }
        return r
      })
    if (filter !== 'all') list = list.filter((r) => r.buses.length > 0)
    if (filter === 'least') list.sort((a, b) => rankOf(bestBus(a)) - rankOf(bestBus(b)))
    else if (userPos) list.sort((a, b) => nearestStopKm(a, userPos) - nearestStopKm(b, userPos))
    return list
  }, [data, query, filter, userPos])

  // "Best pick" only makes sense when there is something to compare it with.
  const bestPickId = useMemo(() => {
    const withFresh = routes.filter((r) => bestBus(r))
    if (withFresh.length < 2) return null
    const top = withFresh.reduce((a, b) => (rankOf(bestBus(b)) < rankOf(bestBus(a)) ? b : a))
    return rankOf(bestBus(top)) <= 1 ? top.id : null
  }, [routes])

  function locate() {
    if (!navigator.geolocation) {
      setMessage('Location is not available on this device.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        setUserPos(p)
        setFlyTarget({ ...p, zoom: 14 })
      },
      () => setMessage('Could not get your location. Check the browser permission.'),
      { timeout: 8000 },
    )
  }

  const scrollable = snap === 'full' && dragTop === null

  return (
    <>
      <div ref={area} className="relative min-h-0 flex-1 overflow-hidden bg-map">
        <div className="absolute inset-0">
          <RouteMap
            routes={routes}
            activeRouteId={hoverId}
            fitKey={`${filter}|${query}|${data?.length ?? 0}|${hoverId ?? ''}`}
            paddingTopLeft={[40, 245]}
            paddingBottomRight={[40, Math.round(areaHeight - tops.half) + 16]}
            userPos={userPos}
            flyTarget={flyTarget}
            onReady={setMap}
            label="Map of Karachi bus routes with buses coloured by crowding"
          />
        </div>

        {/* top bar */}
        <div className="absolute inset-x-4 top-4 z-[1000] flex items-center justify-between">
          <div className={`flex h-11 items-center gap-2 rounded-full bg-white py-0 pl-1.5 pr-3.5 ${floatingShadow}`}>
            <LogoMark size={32} />
            <Wordmark className="text-lg" />
          </div>
          <div className="flex gap-2">
            <div className={`flex h-11 items-center gap-1.5 rounded-full bg-white px-3.5 text-sm font-semibold ${floatingShadow}`}>
              <Icon name="pin" size={16} className="text-blue-700" />
              Karachi
            </div>
            <Link
              to="/login"
              aria-label="Conductor login"
              className={`flex h-11 w-11 items-center justify-center rounded-full bg-white ${floatingShadow}`}
            >
              <Icon name="user" />
            </Link>
          </div>
        </div>

        {/* search */}
        <div className="absolute inset-x-4 top-[72px] z-[1000] flex h-[52px] items-center gap-2.5 rounded-2xl bg-white px-4 shadow-[0_6px_18px_rgba(15,23,42,0.16)]">
          <Icon name="search" className="text-blue-700" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search routes or stops"
            placeholder="Where are you going?"
            className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-slate-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-slate-600"
            >
              <Icon name="x" size={18} />
            </button>
          )}
        </div>

        {/* filters */}
        <div className="absolute inset-x-4 top-[134px] z-[1000] flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          {FILTERS.map((f) => {
            const on = filter === f.id
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={on}
                onClick={() => setFilter(f.id)}
                className={`h-10 shrink-0 rounded-full px-3.5 text-[13px] font-semibold ${
                  on
                    ? 'bg-blue-700 text-white shadow-[0_4px_12px_rgba(29,78,216,0.35)]'
                    : 'bg-white text-slate-900 shadow-[0_4px_12px_rgba(15,23,42,0.14)]'
                }`}
              >
                {f.label}
              </button>
            )
          })}
          <Link
            to="/search"
            className="flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 text-[13px] font-semibold text-blue-700 shadow-[0_4px_12px_rgba(15,23,42,0.14)]"
          >
            <Icon name="swap" size={15} />
            From → To
          </Link>
        </div>

        {/* legend, locate, zoom */}
        <div className="absolute left-4 top-[190px] z-[1000] flex items-center gap-2.5 rounded-xl bg-white/95 px-2.5 py-2 text-[11px] font-semibold text-slate-700 shadow-[0_2px_8px_rgba(15,23,42,0.1)]">
          {LEGEND.map((item) => (
            <span key={item.level} className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: LEVELS[item.level].color }} />
              {item.label}
            </span>
          ))}
        </div>
        <div className="absolute right-4 top-[190px] z-[1000] flex flex-col gap-2">
          <button
            type="button"
            onClick={locate}
            aria-label="Show my location"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-blue-700 shadow-[0_4px_14px_rgba(15,23,42,0.18)]"
          >
            <Icon name="locate" size={22} />
          </button>
          <ZoomButtons map={map} />
        </div>

        {message && (
          <div
            role="status"
            className="absolute left-4 right-20 top-[232px] z-[1000] rounded-xl bg-slate-900 px-3 py-2 text-xs font-medium text-white"
          >
            {message}
          </div>
        )}

        {/* the routes panel: drag the handle up or down */}
        <section
          aria-label={userPos ? 'Routes near you' : 'All routes'}
          style={{
            top: tops.full,
            transform: `translateY(${panelTop - tops.full}px)`,
            transition: dragTop === null ? 'transform 0.32s cubic-bezier(0.2, 0.8, 0.2, 1)' : 'none',
          }}
          className="absolute inset-x-0 bottom-0 z-[1000] flex flex-col gap-2.5 rounded-t-[28px] bg-white px-4 shadow-[0_-10px_30px_rgba(15,23,42,0.16)]"
        >
          {/* OpenStreetMap credit travels with the panel so it is never hidden */}
          <Attribution className="absolute -top-6 left-2" />

          <div
            onPointerDown={onHandleDown}
            onPointerMove={onHandleMove}
            onPointerUp={onHandleUp}
            onPointerCancel={(e) => onHandleUp(e, true)}
            style={{ touchAction: 'none' }}
            className="cursor-grab select-none pt-2 active:cursor-grabbing"
          >
            <button
              type="button"
              onClick={onHandleClick}
              aria-label={snap === 'full' ? 'Make the routes panel smaller' : 'Make the routes panel bigger'}
              aria-expanded={snap === 'full'}
              className="mx-auto flex h-5 w-20 items-center justify-center"
            >
              <span aria-hidden="true" className="h-[5px] w-10 rounded-full bg-slate-300" />
            </button>
            <div className="flex items-baseline justify-between pb-1 pt-1">
              <h2 className="font-display text-[19px] font-bold tracking-tight">
                {userPos ? 'Routes near you' : 'All routes'}
              </h2>
              {USE_MOCKS && <span className="text-xs text-slate-600">Demo data</span>}
            </div>
          </div>

          <div
            className={`flex min-h-0 flex-1 flex-col gap-2.5 pb-4 ${scrollable ? 'overflow-y-auto' : 'overflow-hidden'}`}
          >
            {loading && <CardSkeletons count={3} />}
            {!loading && error && <ErrorState error={error} onRetry={reload} />}
            {!loading && !error && routes.length === 0 && (
              <EmptyState
                title={query ? `No routes match “${query}”` : 'No recent updates'}
                icon={query ? 'search' : 'clock'}
              >
                {query
                  ? 'Try a route number or a stop name, like R1 or Saddar.'
                  : 'No bus has reported crowding for this filter. Try All routes.'}
              </EmptyState>
            )}
            {!loading &&
              !error &&
              routes.map((route, i) => (
                <RouteCard
                  key={route.id}
                  route={route}
                  buses={route.buses}
                  bestPick={route.id === bestPickId}
                  primary={route.id === bestPickId}
                  index={i}
                  onHover={setHoverId}
                />
              ))}
          </div>
        </section>
      </div>
      <BottomNav />
    </>
  )
}
