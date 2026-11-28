import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import { busIcon, stopIcon, userIcon } from '../lib/mapIcons.js'
import { minutesSince, timeAgo } from '../lib/clock.js'
import { CrowdLabel } from './CrowdBars.jsx'
import { DirectionChip } from './Chips.jsx'

const KARACHI = [24.8738, 67.06]
const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'

// Moves the camera to show all points. It only re-runs when `fitKey` changes,
// so the 45-second auto-refresh never makes the map jump while someone is looking at it.
function FitBounds({ points, fitKey, padding, paddingTopLeft, paddingBottomRight }) {
  const map = useMap()
  useEffect(() => {
    map.invalidateSize()
    if (points.length === 0) return
    if (points.length === 1) map.setView(points[0], 14)
    else map.fitBounds(L.latLngBounds(points), paddingTopLeft ? { paddingTopLeft, paddingBottomRight } : { padding })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey])
  return null
}

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// A marker that glides to its new position instead of jumping (a bus moving to the next stop
// after a refresh). The Marker itself is always given its FIRST position; every later move is
// drawn frame by frame with setLatLng, so react-leaflet never jumps it behind our back.
function AnimatedMarker({ position, ...props }) {
  const markerRef = useRef(null)
  const [first] = useState(position)
  const shown = useRef(position)
  const [lat, lng] = position

  useEffect(() => {
    const [fromLat, fromLng] = shown.current
    if (fromLat === lat && fromLng === lng) return undefined
    const marker = markerRef.current
    if (!marker || reducedMotion()) {
      marker?.setLatLng([lat, lng])
      shown.current = [lat, lng]
      return undefined
    }
    const DURATION = 900
    const start = performance.now()
    let frame
    const step = (time) => {
      const k = Math.min(1, (time - start) / DURATION)
      const eased = 1 - (1 - k) ** 3
      const next = [fromLat + (lat - fromLat) * eased, fromLng + (lng - fromLng) * eased]
      marker.setLatLng(next)
      shown.current = next
      if (k < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [lat, lng])

  return <Marker ref={markerRef} position={first} {...props} />
}

function FlyTo({ target }) {
  const map = useMap()
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], target.zoom ?? 14)
  }, [target, map])
  return null
}

function ClickHandler({ onClick }) {
  useMapEvents({ click: (e) => onClick?.({ lat: e.latlng.lat, lng: e.latlng.lng }) })
  return null
}

// A bus pin sits ON the stop the conductor said it is near. There is no GPS.
function placeBuses(routes) {
  const byStop = new Map()
  const items = []
  for (const route of routes) {
    for (const bus of route.buses) {
      if (!bus.status?.nearStop) continue
      const key = bus.status.nearStop.id
      byStop.set(key, (byStop.get(key) ?? 0) + 1)
      items.push({ route, bus, key })
    }
  }
  const seen = new Map()
  return items.map((item) => {
    const index = seen.get(item.key) ?? 0
    seen.set(item.key, index + 1)
    const count = byStop.get(item.key)
    return { ...item, shift: (index - (count - 1) / 2) * 64 }
  })
}

/**
 * Leaflet map used on the home, route, admin and conductor screens.
 *
 * routes:        [{ id, code, stops: [{id,name,lat,lng}], buses: [...] }]
 * activeRouteId: draw this route in blue, the others dashed grey (none = all blue)
 * stopMode:      'numbered' (numbers on every stop of the active route),
 *                'endpoints' (small dots at the start and end), or 'none'
 */
export default function RouteMap({
  routes,
  activeRouteId = null,
  stopMode = 'endpoints',
  fitKey = 'all',
  padding = [48, 48],
  paddingTopLeft = null,
  paddingBottomRight = null,
  userPos = null,
  flyTarget = null,
  onMapClick,
  onReady,
  showBuses = true,
  interactive = true,
  label = 'Map of bus routes in Karachi',
  className = '',
  children,
}) {
  const ordered = useMemo(() => {
    // Draw the active route last so it sits on top of the others.
    return [...routes].sort((a, b) => Number(a.id === activeRouteId) - Number(b.id === activeRouteId))
  }, [routes, activeRouteId])

  const fitPoints = useMemo(() => {
    const focus = activeRouteId ? routes.filter((r) => r.id === activeRouteId) : routes
    return focus.flatMap((r) => r.stops.map((s) => [s.lat, s.lng]))
  }, [routes, activeRouteId])

  const buses = useMemo(() => (showBuses ? placeBuses(routes) : []), [routes, showBuses])

  return (
    <div role="region" aria-label={label} className={`h-full w-full ${className}`}>
      <MapContainer
        ref={onReady}
        center={KARACHI}
        zoom={12}
        zoomControl={false}
        attributionControl={false}
        dragging={interactive}
        scrollWheelZoom={interactive}
        doubleClickZoom={interactive}
        touchZoom={interactive}
        keyboard={interactive}
        className="h-full w-full"
      >
        <TileLayer url={TILES} maxZoom={19} />
        <FitBounds points={fitPoints} fitKey={fitKey} padding={padding} paddingTopLeft={paddingTopLeft} paddingBottomRight={paddingBottomRight} />
        <FlyTo target={flyTarget} />
        {onMapClick && <ClickHandler onClick={onMapClick} />}

        {ordered.map((route) => {
          const points = route.stops.map((s) => [s.lat, s.lng])
          const isActive = !activeRouteId || route.id === activeRouteId
          if (points.length < 2) return null
          return isActive ? (
            <Fragment key={route.id}>
              <Polyline positions={points} pathOptions={{ color: '#FFFFFF', weight: 11, lineCap: 'round', lineJoin: 'round' }} />
              <Polyline positions={points} pathOptions={{ color: '#1D4ED8', weight: 5, lineCap: 'round', lineJoin: 'round' }} />
            </Fragment>
          ) : (
            <Polyline
              key={route.id}
              positions={points}
              pathOptions={{ color: '#94A3B8', weight: 3, dashArray: '6 6' }}
            />
          )
        })}

        {ordered
          .filter((r) => !activeRouteId || r.id === activeRouteId)
          .flatMap((route) => {
            if (stopMode === 'none') return []
            return route.stops.map((stop, i) => {
              const last = route.stops.length - 1
              if (stopMode === 'numbered') {
                return (
                  <Marker
                    key={`${route.id}-${stop.id}-${i}`}
                    position={[stop.lat, stop.lng]}
                    icon={stopIcon(stop.number ?? i + 1, { terminal: i === 0 || i === last })}
                    keyboard={false}
                  >
                    <Popup>
                      <div className="text-sm font-bold">{stop.name}</div>
                      <div className="text-xs text-slate-600">Stop {stop.number ?? i + 1}</div>
                    </Popup>
                  </Marker>
                )
              }
              if (i !== 0 && i !== last) return null
              return (
                <CircleMarker
                  key={`${route.id}-${stop.id}-${i}`}
                  center={[stop.lat, stop.lng]}
                  radius={i === 0 ? 7 : 8}
                  pathOptions={{
                    color: i === 0 ? '#1D4ED8' : '#FFFFFF',
                    fillColor: i === 0 ? '#FFFFFF' : '#1D4ED8',
                    fillOpacity: 1,
                    weight: 3,
                  }}
                >
                  <Popup>
                    <div className="text-sm font-bold">{stop.name}</div>
                    <div className="text-xs text-slate-600">{route.code} · {i === 0 ? 'Start' : 'End'}</div>
                  </Popup>
                </CircleMarker>
              )
            })
          })}

        {buses.map(({ route, bus, shift }) => (
          <AnimatedMarker
            key={bus.id}
            position={[bus.status.nearStop.lat, bus.status.nearStop.lng]}
            icon={busIcon({
              code: bus.code,
              level: bus.status.level,
              direction: bus.direction,
              outdated: bus.status.outdated,
              fresh: !bus.status.outdated && minutesSince(bus.status.updatedAt) <= 10,
              shift,
            })}
            opacity={activeRouteId && route.id !== activeRouteId ? 0.35 : 1}
            zIndexOffset={bus.status.outdated ? 0 : 500}
            keyboard={false}
          >
            <Popup>
              <div className="flex min-w-[170px] flex-col gap-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold">{bus.code}</span>
                  <span className="text-xs font-semibold text-slate-600">{route.code}</span>
                </div>
                <div>
                  <DirectionChip direction={bus.direction} />
                </div>
                <CrowdLabel level={bus.status.level} outdated={bus.status.outdated} size="sm" />
                <div className="text-xs text-slate-600">
                  Near {bus.status.nearStop.name} · {timeAgo(bus.status.updatedAt)}
                </div>
              </div>
            </Popup>
          </AnimatedMarker>
        ))}

        {userPos && <Marker position={[userPos.lat, userPos.lng]} icon={userIcon} keyboard={false} />}
        {children}
      </MapContainer>
    </div>
  )
}
