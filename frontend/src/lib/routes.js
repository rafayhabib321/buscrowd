import { LEVELS } from './crowd.js'
import { minutesSince } from './clock.js'

// "Towards Malir" -> "to Malir" (short caption under map pins)
export const shortHeading = (direction = '') => direction.replace(/^towards\s+/i, 'to ')

export const isFresh = (bus) => Boolean(bus.status) && !bus.status.outdated

export function freshBuses(route, maxAgeMin = Infinity) {
  return route.buses.filter((b) => isFresh(b) && minutesSince(b.status.updatedAt) <= maxAgeMin)
}

export function bestBus(route) {
  const fresh = freshBuses(route)
  if (fresh.length === 0) return null
  return fresh.reduce((best, b) =>
    LEVELS[b.status.level].rank < LEVELS[best.status.level].rank ? b : best,
  )
}

export function worstBus(route) {
  const fresh = freshBuses(route)
  if (fresh.length === 0) return null
  return fresh.reduce((worst, b) =>
    LEVELS[b.status.level].rank > LEVELS[worst.status.level].rank ? b : worst,
  )
}

// Search by route code, route ends or any stop name (must-have search).
export function matchRoute(route, query) {
  const q = query.trim().toLowerCase()
  if (!q) return true
  const fields = [route.code, route.origin, route.destination, route.headsign]
  return (
    fields.some((v) => v?.toLowerCase().includes(q)) ||
    (route.stops ?? []).some((s) => s.name.toLowerCase().includes(q))
  )
}

export function distanceKm(a, b) {
  const rad = (d) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(h))
}

export function nearestStopKm(route, pos) {
  return Math.min(...route.stops.map((s) => distanceKm(pos, s)))
}
