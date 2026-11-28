// Fake API used until the real backend exists. It returns the exact shapes
// described in docs/API.md, so switching to the real API changes nothing in the UI.
import { db } from '../mocks/data.js'
import { ApiError } from './errors.js'
import { readAuth, getToken } from '../lib/authStorage.js'
import { isLevel } from '../lib/crowd.js'
import { matchRoute } from '../lib/routes.js'

const OUTDATED_AFTER_MIN = 30
const UNDO_WINDOW_SEC = 60
const wait = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms))
const ageMin = (iso) => (Date.now() - Date.parse(iso)) / 60000
let counter = 100
const nextId = (prefix) => `${prefix}_${++counter}`

const stopById = (id) => db.stops.find((s) => s.id === id)
const busById = (id) => db.buses.find((b) => b.id === id)
const busByCode = (code) => db.buses.find((b) => b.code.toLowerCase() === String(code).trim().toLowerCase())

function statusOf(busId) {
  const latest = db.updates
    .filter((u) => u.bus === busId && !u.undone)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))[0]
  if (!latest) return null
  return {
    level: latest.level,
    nearStop: stopById(latest.nearStop),
    updatedAt: latest.createdAt,
    outdated: ageMin(latest.createdAt) > OUTDATED_AFTER_MIN,
  }
}

const busView = (bus) => ({
  id: bus.id,
  code: bus.code,
  route: bus.route,
  direction: bus.direction,
  status: statusOf(bus.id),
})

const routeDetail = (route) => ({
  id: route.id,
  code: route.code,
  origin: route.origin,
  destination: route.destination,
  headsign: route.headsign,
  active: route.active,
  stops: route.stops.map(stopById),
  buses: db.buses.filter((b) => b.route === route.id).map(busView),
  serverTime: new Date().toISOString(),
})

function currentUser(role) {
  const token = getToken()
  const user = token && db.users.find((u) => `mock.${u.id}` === token)
  if (!user) throw new ApiError(401, 'UNAUTHORIZED', 'Please log in again.')
  if (role && user.role !== role) throw new ApiError(403, 'FORBIDDEN', 'You do not have access to this.')
  return user
}

const assignedBusOf = (user) => {
  const bus = user.assignedBus && busById(user.assignedBus)
  return bus ? { id: bus.id, code: bus.code, route: bus.route } : null
}

const publicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  assignedBus: assignedBusOf(user),
})

export const mockApi = {
  // ---- public ----
  async getRoutes(q = '') {
    await wait()
    const routes = db.routes
      .filter((r) => matchRoute(routeDetail(r), q))
      .map((r) => ({
        id: r.id,
        code: r.code,
        origin: r.origin,
        destination: r.destination,
        headsign: r.headsign,
        stopCount: r.stops.length,
        busCount: db.buses.filter((b) => b.route === r.id).length,
        active: r.active,
      }))
    return { routes }
  },

  async getRoute(id) {
    await wait()
    const route = db.routes.find((r) => r.id === id)
    if (!route) throw new ApiError(404, 'NOT_FOUND', 'That route does not exist.')
    return routeDetail(route)
  },

  async getStops() {
    await wait(120)
    return { stops: db.stops }
  },

  async search(from, to) {
    await wait()
    if (!from?.trim() || !to?.trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Enter both a From and a To stop.')
    }
    const f = from.trim().toLowerCase()
    const t = to.trim().toLowerCase()
    const results = []
    for (const route of db.routes.filter((r) => r.active)) {
      const names = route.stops.map((id) => stopById(id).name.toLowerCase())
      const fi = names.findIndex((n) => n.includes(f))
      const ti = names.findIndex((n, i) => i > fi && n.includes(t))
      if (fi === -1 || ti === -1) continue
      results.push({
        route: { id: route.id, code: route.code, headsign: route.headsign },
        stopsBetween: ti - fi,
        buses: db.buses
          .filter((b) => b.route === route.id)
          .map(busView)
          .filter((b) => b.status)
          .map((b) => ({
            id: b.id,
            code: b.code,
            level: b.status.level,
            nearStop: b.status.nearStop.name,
            updatedAt: b.status.updatedAt,
            outdated: b.status.outdated,
          })),
      })
    }
    return { from, to, results }
  },

  // ---- auth ----
  async login(email, password) {
    await wait()
    const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase())
    if (!user || user.password !== password) {
      throw new ApiError(401, 'UNAUTHORIZED', 'Wrong email or password.')
    }
    if (user.status === 'pending') {
      throw new ApiError(403, 'FORBIDDEN', 'Your account is waiting for an admin to approve it.')
    }
    if (user.status !== 'approved') {
      throw new ApiError(403, 'FORBIDDEN', 'This account is not active. Contact an admin.')
    }
    return { token: `mock.${user.id}`, user: publicUser(user) }
  },

  async register({ name, email, password, busCode }) {
    await wait()
    if (db.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
      throw new ApiError(409, 'CONFLICT', 'That email is already registered.')
    }
    db.users.push({
      id: nextId('user'),
      name: name.trim(),
      email: email.trim(),
      password,
      role: 'conductor',
      status: 'pending',
      assignedBus: null,
      requestedBus: busCode?.trim() || null,
      createdAt: new Date().toISOString(),
    })
    return { message: 'Request received. An admin must approve your account.' }
  },

  // ---- conductor ----
  async postUpdate({ bus, level, nearStop }) {
    await wait()
    const user = currentUser('conductor')
    const fields = {}
    if (!isLevel(level)) fields.level = 'Pick a crowd level.'
    if (!nearStop || !stopById(nearStop)) fields.nearStop = 'Pick the stop the bus is near.'
    if (Object.keys(fields).length) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Check the highlighted fields.', fields)
    }
    if (user.assignedBus !== bus) {
      throw new ApiError(403, 'FORBIDDEN', 'You can only update your assigned bus.')
    }
    const createdAt = new Date().toISOString()
    const update = { id: nextId('upd'), bus, level, nearStop, conductor: user.id, createdAt, undone: false }
    db.updates.push(update)
    return {
      id: update.id,
      bus,
      level,
      nearStop: { id: nearStop, name: stopById(nearStop).name },
      createdAt,
      undoUntil: new Date(Date.parse(createdAt) + UNDO_WINDOW_SEC * 1000).toISOString(),
    }
  },

  async myUpdates(limit = 20) {
    await wait()
    const user = currentUser('conductor')
    const updates = db.updates
      .filter((u) => u.conductor === user.id)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .slice(0, limit)
      .map((u) => ({
        id: u.id,
        level: u.level,
        nearStop: stopById(u.nearStop).name,
        createdAt: u.createdAt,
        undone: u.undone,
      }))
    return { updates }
  },

  async undoUpdate(id) {
    await wait()
    const user = currentUser('conductor')
    const update = db.updates.find((u) => u.id === id && u.conductor === user.id)
    if (!update) throw new ApiError(404, 'NOT_FOUND', 'That update does not exist.')
    if (ageMin(update.createdAt) * 60 > UNDO_WINDOW_SEC) {
      throw new ApiError(410, 'UNDO_EXPIRED', 'Undo is only possible within 60 seconds.')
    }
    update.undone = true
  },

  // ---- admin ----
  async getConductors(status) {
    await wait()
    currentUser('admin')
    const conductors = db.users
      .filter((u) => u.role === 'conductor' && (!status || u.status === status))
      .map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        status: u.status,
        requestedBus: u.requestedBus ?? null,
        createdAt: u.createdAt ?? null,
      }))
    return { conductors }
  },

  async patchConductor(id, { status, assignedBus }) {
    await wait()
    currentUser('admin')
    const user = db.users.find((u) => u.id === id)
    if (!user) throw new ApiError(404, 'NOT_FOUND', 'That conductor does not exist.')
    if (status === 'approved' && !busById(assignedBus)) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Pick a valid bus before approving.', {
        assignedBus: 'Required',
      })
    }
    user.status = status
    if (status === 'approved') user.assignedBus = assignedBus
  },

  async adminStats() {
    await wait()
    currentUser('admin')
    const crowding = { empty: 0, half: 0, full: 0, overloaded: 0, outdated: 0 }
    let activeBuses = 0
    for (const bus of db.buses) {
      const status = statusOf(bus.id)
      if (!status) continue
      if (status.outdated) crowding.outdated += 1
      else {
        crowding[status.level] += 1
        activeBuses += 1
      }
    }
    const flagged = await mockApi.adminFlagged()
    return {
      activeBuses,
      updatesToday: db.updates.filter((u) => !u.undone && ageMin(u.createdAt) < 24 * 60).length,
      pendingConductors: db.users.filter((u) => u.status === 'pending').length,
      flaggedCount: flagged.flagged.length,
      crowding,
    }
  },

  async adminFlagged() {
    await wait(120)
    currentUser('admin')
    const stale = db.buses
      .map((bus) => ({ bus, status: statusOf(bus.id) }))
      .filter(({ status }) => status && ageMin(status.updatedAt) >= 45)
      .map(({ bus, status }) => ({ bus: bus.code, reason: 'NO_UPDATE_45_MIN', lastUpdateAt: status.updatedAt }))
    return { flagged: [...stale, ...db.extraFlags] }
  },

  async adminUpdates({ limit = 20 } = {}) {
    await wait()
    currentUser('admin')
    const rows = db.updates
      .filter((u) => !u.undone)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    return {
      updates: rows.slice(0, limit).map((u) => ({
        id: u.id,
        bus: busById(u.bus).code,
        conductor: db.users.find((x) => x.id === u.conductor)?.name ?? 'Unknown',
        level: u.level,
        nearStop: stopById(u.nearStop).name,
        createdAt: u.createdAt,
      })),
      page: 1,
      total: rows.length,
    }
  },

  // High-level save used by the admin route form. The real HTTP version does
  // the same work as several calls (stops, route, buses); the mock does it directly.
  async saveRoute(payload, id) {
    await wait()
    currentUser('admin')
    const stopIds = payload.stops.map((s) => {
      if (s.id && stopById(s.id)) return s.id
      const created = { id: nextId('stop'), name: s.name.trim(), lat: Number(s.lat), lng: Number(s.lng) }
      db.stops.push(created)
      return created.id
    })
    const base = {
      code: payload.code.trim(),
      origin: payload.origin.trim(),
      destination: payload.destination.trim(),
      headsign: payload.headsign.trim(),
      active: payload.active,
      stops: stopIds,
    }
    let route
    if (id) {
      route = db.routes.find((r) => r.id === id)
      if (!route) throw new ApiError(404, 'NOT_FOUND', 'That route does not exist.')
      Object.assign(route, base)
    } else {
      route = { id: nextId('route'), ...base }
      db.routes.push(route)
      if (payload.createReturnRoute) {
        db.routes.push({
          id: nextId('route'),
          ...base,
          code: `${base.code}R`,
          origin: base.destination,
          destination: base.origin,
          headsign: `Towards ${base.origin}`,
          stops: [...stopIds].reverse(),
        })
      }
    }
    for (const code of payload.newBusCodes ?? []) {
      if (busByCode(code)) continue
      db.buses.push({ id: nextId('bus'), code: code.trim(), route: route.id, direction: base.headsign })
    }
    return routeDetail(route)
  },

  async deleteRoute(id) {
    await wait()
    currentUser('admin')
    const index = db.routes.findIndex((r) => r.id === id)
    if (index === -1) throw new ApiError(404, 'NOT_FOUND', 'That route does not exist.')
    db.routes.splice(index, 1)
    db.buses = db.buses.filter((b) => b.route !== id)
  },
}

export const mockSession = () => readAuth()
