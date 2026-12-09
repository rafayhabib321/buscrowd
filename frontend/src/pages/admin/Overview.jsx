import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, USE_MOCKS } from '../../api/index.js'
import { errorMessage } from '../../api/errors.js'
import CountUp from '../../components/CountUp.jsx'
import { CrowdPill } from '../../components/CrowdBars.jsx'
import { FormError } from '../../components/Form.jsx'
import RouteMap from '../../components/RouteMap.jsx'
import { Attribution, ZoomButtons } from '../../components/MapControls.jsx'
import { EmptyState, ErrorState, Loading } from '../../components/States.jsx'
import Toast from '../../components/Toast.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { useNetwork } from '../../hooks/useNetwork.js'
import { timeAgo } from '../../lib/clock.js'
import { worstBus } from '../../lib/routes.js'

const card = 'rounded-2xl border border-slate-200 bg-white p-5'
const h2 = 'font-display text-lg font-bold'
const btnGhost = 'h-10 rounded-[10px] border border-slate-300 bg-white px-3.5 text-[13px] font-semibold hover:bg-slate-50'
const btnPrimary = 'h-10 rounded-[10px] bg-blue-700 px-3.5 text-[13px] font-semibold text-white hover:bg-blue-800 disabled:opacity-60'

const REASONS = {
  NO_UPDATE_45_MIN: ['No update for 45+ min', 'Passengers see this bus as Outdated'],
  MULTIPLE_DEVICES: ['Possible duplicate login', 'Two devices updating the same bus'],
}

function Stat({ label, value, accent }) {
  return (
    <div className={card}>
      <div className="text-[13px] font-semibold text-slate-600">{label}</div>
      <div className={`mt-1.5 font-display text-[34px] font-bold ${accent ? 'text-blue-700' : ''}`}>
        <CountUp value={value} />
      </div>
    </div>
  )
}

function Approvals({ onChanged, notify }) {
  const [leaving, setLeaving] = useState(null)
  const pending = useAsync(() => api.getConductors('pending'), [])
  const buses = useAsync(async () => {
    const { routes } = await api.getRoutes()
    const details = await Promise.all(routes.map((r) => api.getRoute(r.id)))
    return details.flatMap((r) => r.buses.map((b) => ({ ...b, routeCode: r.code })))
  }, [])
  const [picked, setPicked] = useState({})
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')

  const rows = pending.data?.conductors ?? []
  const allBuses = buses.data ?? []

  async function decide(c, status) {
    setError('')
    const wanted = picked[c.id] ?? allBuses.find((b) => b.code === c.requestedBus)?.id
    if (status === 'approved' && !wanted) {
      setError(`Pick a bus for ${c.name} before approving.`)
      return
    }
    setBusyId(c.id)
    try {
      await api.patchConductor(c.id, { status, assignedBus: status === 'approved' ? wanted : undefined })
      notify(status === 'approved' ? `${c.name} approved` : `${c.name} rejected`)
      // Let the row slide away before it is removed from the list.
      setLeaving(c.id)
      await new Promise((resolve) => setTimeout(resolve, 320))
      await pending.reload()
      setLeaving(null)
      onChanged()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <section id="conductors" className={`${card} scroll-mt-6 flex-[3_1_420px] min-w-0`}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className={h2}>Pending conductor approvals</h2>
        {rows.length > 0 && (
          <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-900">{rows.length} new</span>
        )}
      </div>
      {pending.loading && <Loading />}
      {pending.error && <ErrorState error={pending.error} onRetry={pending.reload} />}
      <FormError>{error}</FormError>
      {!pending.loading && !pending.error && rows.length === 0 && (
        <EmptyState icon="check" title="No pending requests">New conductor requests will appear here.</EmptyState>
      )}
      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-600">
                <th className="py-2 pr-2 font-semibold">Name</th>
                <th className="p-2 font-semibold">Bus</th>
                <th className="py-2 pl-2 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => {
                const guess = allBuses.find((b) => b.code === c.requestedBus)?.id ?? ''
                return (
                  <tr
                    key={c.id}
                    className={`border-t border-slate-200 transition-all duration-300 ${
                      leaving === c.id ? 'translate-x-8 opacity-0' : ''
                    }`}
                  >
                    <td className="py-3 pr-2">
                      <div className="font-semibold">{c.name}</div>
                      <div className="text-xs text-slate-600">{c.email}</div>
                    </td>
                    <td className="p-2">
                      <select
                        aria-label={`Bus for ${c.name}`}
                        value={picked[c.id] ?? guess}
                        onChange={(e) => setPicked((p) => ({ ...p, [c.id]: e.target.value }))}
                        className="h-10 rounded-lg border border-slate-300 bg-white px-2 text-sm"
                      >
                        <option value="">{c.requestedBus ? `Asked: ${c.requestedBus}` : 'Pick a bus'}</option>
                        {allBuses.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.code} ({b.routeCode})
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="space-x-1.5 whitespace-nowrap py-2 pl-2 text-right">
                      <button type="button" disabled={busyId === c.id} onClick={() => decide(c, 'approved')} className={btnPrimary}>
                        Approve
                      </button>
                      <button type="button" disabled={busyId === c.id} onClick={() => decide(c, 'rejected')} className={btnGhost}>
                        Reject
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}


function ApprovedConductors({ refreshKey }) {
  const approved = useAsync(() => api.getConductors('approved'), [refreshKey])
  const rows = approved.data?.conductors ?? []

  return (
    <section id="approved-conductors" className={`${card} min-w-0`}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className={h2}>Approved Conductors</h2>
        <span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-900">
          {rows.length} approved
        </span>
      </div>

      {approved.loading && <Loading />}
      {approved.error && <ErrorState error={approved.error} onRetry={approved.reload} />}

      {!approved.loading && !approved.error && rows.length === 0 && (
        <EmptyState icon="users" title="No approved conductors">
          Approved conductors will appear here.
        </EmptyState>
      )}

      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] border-collapse text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-600">
                <th className="py-2 pr-2 font-semibold">Name</th>
                <th className="p-2 font-semibold">Email</th>
                <th className="py-2 pl-2 font-semibold">Assigned bus</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} className="border-t border-slate-200">
                  <td className="py-3 pr-2 font-semibold">{c.name}</td>
                  <td className="p-2">{c.email}</td>
                  <td className="py-3 pl-2">
                    {c.assignedBus?.code ?? 'Not assigned'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}


function Flagged({ flagged }) {
  const [dismissed, setDismissed] = useState([])
  const rows = (flagged.data?.flagged ?? []).filter((f) => !dismissed.includes(`${f.bus}|${f.reason}`))
  return (
    <section id="flagged" className={`${card} scroll-mt-6 flex-[2_1_300px] min-w-0`}>
      <h2 className={`${h2} mb-3`}>Flagged updates</h2>
      {flagged.loading && <Loading />}
      {flagged.error && <ErrorState error={flagged.error} onRetry={flagged.reload} />}
      {!flagged.loading && !flagged.error && rows.length === 0 && (
        <EmptyState icon="check" title="Nothing flagged">Buses with no update or duplicate logins show up here.</EmptyState>
      )}
      <div className="flex flex-col gap-2.5">
        {rows.map((f) => {
          const [title, sub] = REASONS[f.reason] ?? [f.reason, '']
          return (
            <div key={`${f.bus}|${f.reason}`} className="rounded-xl border border-slate-200 p-3">
              <div className="text-sm font-semibold">
                {f.bus} · {title}
              </div>
              <div className="mt-0.5 text-xs text-slate-600">
                {sub} · last update {timeAgo(f.lastUpdateAt)}
              </div>
              <button
                type="button"
                onClick={() => setDismissed((d) => [...d, `${f.bus}|${f.reason}`])}
                className="mt-2.5 h-10 rounded-[10px] px-2 text-[13px] font-semibold text-slate-600 hover:bg-slate-100"
              >
                Dismiss
              </button>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export default function Overview() {
  const stats = useAsync(() => api.adminStats(), [], { refreshMs: 45000 })
  const flagged = useAsync(() => api.adminFlagged(), [], { refreshMs: 45000 })
  const network = useNetwork({ includeInactive: true })
  const [map, setMap] = useState(null)
  const [search, setSearch] = useState('')
  const [deleting, setDeleting] = useState(null)
  const [tableError, setTableError] = useState('')
  const [toast, setToast] = useState(null)
  const [conductorRefresh, setConductorRefresh] = useState(0)

  useEffect(() => {
    if (!toast) return undefined
    const timer = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(timer)
  }, [toast])

  const routes = network.data ?? []
  const shown = routes.filter((r) => `${r.code} ${r.origin} ${r.destination}`.toLowerCase().includes(search.trim().toLowerCase()))
  const s = stats.data

  async function remove(route) {
    if (!window.confirm(`Delete route ${route.code} and its buses? This cannot be undone.`)) return
    setTableError('')
    setDeleting(route.id)
    try {
      await api.deleteRoute(route.id)
      await network.reload()
      stats.reload()
    } catch (err) {
      setTableError(errorMessage(err))
    } finally {
      setDeleting(null)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[28px] font-bold tracking-tight">Overview</h1>
          <p className="mt-0.5 text-sm text-slate-600">
            Live crowding across all routes{USE_MOCKS ? ' (demo data)' : ''}
          </p>
        </div>
        <Link to="/admin/routes/new" className="flex h-11 items-center rounded-xl bg-blue-700 px-4 text-sm font-bold text-white hover:bg-blue-800">
          + Add route
        </Link>
      </div>

      {stats.error && <ErrorState error={stats.error} onRetry={stats.reload} />}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-4">
        <Stat label="Active routes" value={routes.filter((r) => r.active).length || (network.loading ? '…' : 0)} />
        <Stat label="Buses reporting now" value={s ? s.activeBuses : '…'} />
        <Stat label="Conductor updates today" value={s ? s.updatesToday : '…'} />
        <Stat label="Needs review" value={s ? s.pendingConductors + s.flaggedCount : '…'} accent />
      </div>

      <div className="flex flex-wrap items-start gap-4">
        <Approvals
          onChanged={() => {
            stats.reload()
            setConductorRefresh((v) => v + 1)
          }}
          notify={(message) => setToast({ id: Date.now(), message })}
        />
        <Flagged flagged={flagged} />
      </div>

<ApprovedConductors refreshKey={conductorRefresh} />

      <section className={card}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className={h2}>Crowding map</h2>
          <span className="text-xs text-slate-600">Pins sit at the stop each conductor reported</span>
        </div>
        <div className="relative h-[320px] overflow-hidden rounded-xl">
          {network.loading ? <Loading /> : <RouteMap routes={routes.filter((r) => r.active)} stopMode="endpoints" onReady={setMap} label="Map of all routes with buses coloured by crowding" />}
          <ZoomButtons map={map} className="absolute right-3 top-3 z-[1000]" />
          <Attribution className="absolute bottom-2 right-2 z-[1000]" />
        </div>
      </section>

      <section id="routes" className={`${card} scroll-mt-6`}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className={h2}>Routes and buses</h2>
          <input
            type="search"
            aria-label="Search routes"
            placeholder="Search routes"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 w-56 max-w-full rounded-[10px] border border-slate-300 px-3 text-sm"
          />
        </div>
        <FormError>{tableError}</FormError>
        {network.error && <ErrorState error={network.error} onRetry={network.reload} />}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-600">
                <th className="py-2 pr-2 font-semibold">Route</th>
                <th className="p-2 font-semibold">Stops</th>
                <th className="p-2 font-semibold">Buses</th>
                <th className="p-2 font-semibold">Current crowding</th>
                <th className="py-2 pl-2 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => {
                const worst = worstBus(r)
                return (
                  <tr key={r.id} className="border-t border-slate-200">
                    <td className="py-3 pr-2 font-semibold">
                      {r.code} {r.origin} to {r.destination}
                      {!r.active && <span className="ml-2 rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700">Inactive</span>}
                    </td>
                    <td className="p-2">{r.stops.length}</td>
                    <td className="p-2">{r.buses.length}</td>
                    <td className="p-2">
                      {worst ? <CrowdPill level={worst.status.level} /> : <span className="rounded-full bg-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700">Outdated</span>}
                    </td>
                    <td className="space-x-1.5 whitespace-nowrap py-2 pl-2 text-right">
                      <Link to={`/admin/routes/${r.id}`} className={`${btnGhost} inline-flex items-center`}>
                        Edit
                      </Link>
                      <button type="button" disabled={deleting === r.id} onClick={() => remove(r)} className={`${btnGhost} text-red-800`}>
                        Delete
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {!network.loading && shown.length === 0 && <EmptyState title="No routes found">Try a different search, or add a route.</EmptyState>}
      </section>
      <Toast toast={toast} />
    </div>
  )
}
