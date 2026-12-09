// The real API client. Used when VITE_API_URL is set (see .env.example).
// Every function here matches the same-named function in mock.js.
import { ApiError } from './errors.js'
import { getToken } from '../lib/authStorage.js'

const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

async function request(path, { method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const response = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  if (response.status === 204) return null
  let data = null
  try {
    data = await response.json()
  } catch {
    // empty or non-JSON body
  }
  if (!response.ok) {
    const e = data?.error
    throw new ApiError(
      response.status,
      e?.code ?? 'SERVER_ERROR',
      e?.message ?? 'The server had a problem. Please try again.',
      e?.fields,
    )
  }
  return data
}

const qs = (params) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''))
  return s.size ? `?${s}` : ''
}

export const httpApi = {
  getRoutes: (q) => request(`/api/routes${qs({ q })}`),
  getRoute: (id) => request(`/api/routes/${id}`),
  getStops: () => request('/api/stops'),
  search: (from, to) => request(`/api/routes/search${qs({ from, to })}`),

  login: (email, password) => request('/api/auth/login', { method: 'POST', body: { email, password } }),
  register: (body) => request('/api/auth/register', { method: 'POST', body }),

  postUpdate: (body) => request('/api/updates', { method: 'POST', body }),
  myUpdates: (limit = 20) => request(`/api/updates/mine${qs({ limit })}`),
  undoUpdate: (id) => request(`/api/updates/${id}`, { method: 'DELETE' }),

  getConductors: (status) => request(`/api/admin/conductors${qs({ status })}`),
  patchConductor: (id, body) => request(`/api/admin/conductors/${id}`, { method: 'PATCH', body }),
  adminStats: () => request('/api/admin/stats'),
  adminFlagged: () => request('/api/admin/flagged'),
  adminUpdates: ({ limit = 20 } = {}) => request(`/api/admin/updates${qs({ limit })}`),

  // The form edits stops inline, so saving a route is a few calls in a row:
  // create any new stops, then the route, then any new buses.
  async saveRoute(payload, id) {
    const stopIds = []
    for (const s of payload.stops) {
      if (s.id) {
        stopIds.push(s.id)
      } else {
        const created = await request('/api/admin/stops', {
          method: 'POST',
          body: { name: s.name.trim(), lat: Number(s.lat), lng: Number(s.lng) },
        })
        stopIds.push(created.id)
      }
    }
    const body = {
      code: payload.code.trim(),
      origin: payload.origin.trim(),
      destination: payload.destination.trim(),
      headsign: payload.headsign.trim(),
      stops: stopIds,
      active: payload.active,
      ...(id ? {} : { createReturnRoute: payload.createReturnRoute }),
    }
    const route = id
      ? await request(`/api/admin/routes/${id}`, { method: 'PUT', body })
      : await request('/api/admin/routes', { method: 'POST', body })
    for (const code of payload.newBusCodes ?? []) {
      await request('/api/admin/buses', {
        method: 'POST',
        body: { code: code.trim(), route: route.id, direction: body.headsign },
      })
    }
    return route
  },

  createBus: (payload) =>
  request('/api/admin/buses', {
    method: 'POST',
    body: payload,
  }),

  deleteRoute: (id) => request(`/api/admin/routes/${id}`, { method: 'DELETE' }),
}
