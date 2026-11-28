import { api } from '../api/index.js'
import { syncClock } from '../lib/clock.js'
import { useAsync } from './useAsync.js'

export const POLL_MS = 45000

// Loads every route with its stops and buses (the "whole network").
// The list endpoint only has counts, so each route's detail is fetched too.
export function useNetwork({ includeInactive = false, refreshMs = POLL_MS } = {}) {
  return useAsync(
    async () => {
      const { routes } = await api.getRoutes()
      const wanted = routes.filter((r) => includeInactive || r.active)
      const details = await Promise.all(wanted.map((r) => api.getRoute(r.id)))
      if (details[0]) syncClock(details[0].serverTime)
      return details
    },
    [includeInactive],
    { refreshMs },
  )
}
