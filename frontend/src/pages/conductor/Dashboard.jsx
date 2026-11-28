import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../api/index.js'
import { errorMessage } from '../../api/errors.js'
import ConductorHeader from '../../components/ConductorHeader.jsx'
import { CrowdBars, CrowdLabel } from '../../components/CrowdBars.jsx'
import { FormError, SelectField } from '../../components/Form.jsx'
import Icon from '../../components/Icon.jsx'
import RouteStrip from '../../components/RouteStrip.jsx'
import { ErrorState, FieldError, Loading } from '../../components/States.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { syncClock, timeAgo } from '../../lib/clock.js'
import { LEVEL_ORDER, LEVELS } from '../../lib/crowd.js'

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const bus = user.assignedBus

  const { data: route, error, loading, reload } = useAsync(async () => {
    if (!bus) return null
    const r = await api.getRoute(bus.route)
    syncClock(r.serverTime)
    return r
  }, [bus?.route])

  const [level, setLevel] = useState(null)
  const [picked, setPicked] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  const myBus = route?.buses.find((b) => b.id === bus?.id)
  const last = myBus?.status

  // The stop picker starts at the stop of the last report (the bus usually moves one stop at a time).
  const nearStop = picked || last?.nearStop?.id || route?.stops[0]?.id || ''

  async function publish(e) {
    e.preventDefault()
    setFormError('')
    const found = {}
    if (!level) found.level = 'Pick how crowded the bus is.'
    if (!nearStop) found.nearStop = 'Pick the stop the bus is near.'
    setErrors(found)
    if (Object.keys(found).length) return

    setBusy(true)
    try {
      const update = await api.postUpdate({ bus: bus.id, level, nearStop })
      navigate('/conductor/sent', { state: { update, route: { id: route.id, code: route.code, origin: route.origin, destination: route.destination, stops: route.stops }, busCode: bus.code } })
    } catch (err) {
      if (err.fields) setErrors(err.fields)
      setFormError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <ConductorHeader />
      <div className="flex flex-col gap-3 px-5 pb-6 pt-4">
        <h1 className="font-display text-[26px] font-bold tracking-tight">Hello, {user.name.split(' ')[0]}</h1>

        <div className="flex items-center gap-2.5 rounded-xl bg-amber-100 px-3 py-2.5 text-[13px] font-medium text-amber-950">
          <Icon name="shieldAlert" size={18} />
          Only update when the bus is safely stopped.
        </div>

        {!bus && (
          <div role="status" className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
            <strong className="block text-base text-slate-900">No bus assigned yet</strong>
            An admin needs to assign a bus to your account before you can post updates.
          </div>
        )}

        {bus && loading && <Loading label="Loading your route…" />}
        {bus && !loading && error && <ErrorState error={error} onRetry={reload} />}

        {bus && route && (
          <form onSubmit={publish} noValidate className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-2.5">
              <SelectField id="bus" label="Bus" value={bus.id} disabled onChange={() => {}}>
                <option value={bus.id}>{bus.code}</option>
              </SelectField>
              <SelectField id="route" label="Route" value={route.id} disabled onChange={() => {}}>
                <option value={route.id}>
                  {route.code} {route.origin} to {route.destination}
                </option>
              </SelectField>
            </div>

            <div className="flex items-center justify-between rounded-[14px] border border-slate-200 bg-white px-3.5 py-3">
              <div className="text-xs text-slate-600">
                <div>Last reported status</div>
                <div className="mt-0.5">{last ? `Updated ${timeAgo(last.updatedAt)}` : 'No update yet'}</div>
              </div>
              {last ? <CrowdLabel level={last.level} outdated={last.outdated} /> : <CrowdLabel outdated />}
            </div>

            <RouteStrip stops={route.stops} nearStopId={nearStop} />

            <fieldset className="flex flex-col gap-2.5">
              <legend className="mb-1 font-display text-[17px] font-bold">Update occupancy</legend>
              <div className="grid grid-cols-2 gap-2.5">
                {LEVEL_ORDER.map((key) => {
                  const cfg = LEVELS[key]
                  const on = level === key
                  return (
                    <label
                      key={key}
                      className={`relative flex min-h-[92px] cursor-pointer flex-col gap-1.5 rounded-2xl p-3 text-left has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-blue-300 ${
                        on ? 'pop border-2 border-blue-700 bg-blue-50' : 'border border-slate-300 bg-white'
                      }`}
                    >
                      <input
                        type="radio"
                        name="level"
                        value={key}
                        checked={on}
                        onChange={() => {
                          setLevel(key)
                          setErrors((x) => ({ ...x, level: undefined }))
                        }}
                        className="sr-only"
                      />
                      <CrowdBars level={key} height={22} width={7} />
                      <span className="text-[17px] font-bold">{cfg.label}</span>
                      <span className="text-xs text-slate-600">{cfg.hint}</span>
                      {on && (
                        <span
                          aria-hidden="true"
                          className="check-in absolute right-2.5 top-2.5 flex h-[22px] w-[22px] items-center justify-center rounded-full bg-blue-700 text-white"
                        >
                          <Icon name="check" size={14} stroke={3} />
                        </span>
                      )}
                    </label>
                  )
                })}
              </div>
              <FieldError id="level-error">{errors.level}</FieldError>
            </fieldset>

            <SelectField
              id="nearStop"
              label="Bus is currently near"
              value={nearStop}
              onChange={(e) => setPicked(e.target.value)}
              error={errors.nearStop}
            >
              {route.stops.map((s, i) => (
                <option key={s.id} value={s.id}>
                  {i + 1}. {s.name}
                </option>
              ))}
            </SelectField>

            <FormError>{formError}</FormError>

            <button
              type="submit"
              disabled={busy}
              className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[14px] bg-blue-700 text-base font-bold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {busy && (
                <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              )}
              Publish update
            </button>
          </form>
        )}
      </div>
    </>
  )
}
