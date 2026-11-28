import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../../api/index.js'
import { errorMessage } from '../../api/errors.js'
import { FormError } from '../../components/Form.jsx'
import RouteMap from '../../components/RouteMap.jsx'
import { Attribution, ZoomButtons } from '../../components/MapControls.jsx'
import { ErrorState, FieldError, Loading } from '../../components/States.jsx'
import { useAsync } from '../../hooks/useAsync.js'

const card = 'rounded-2xl border border-slate-200 bg-white p-5'
const h2 = 'font-display text-lg font-bold'
const input = 'h-11 w-full rounded-[10px] border bg-white px-3 text-sm outline-none focus:border-blue-700'
const iconBtn = 'h-10 w-10 rounded-lg border border-slate-300 bg-white text-slate-900 hover:bg-slate-50 disabled:opacity-40'

// Karachi range only (admin typing mistakes like swapped lat/lng are caught here).
const LAT = [24.7, 25.2]
const LNG = [66.8, 67.5]
const blank = () => ({ key: crypto.randomUUID(), id: null, name: '', lat: '', lng: '', orig: null })

function fromRoute(route) {
  return route.stops.map((s) => ({
    key: s.id,
    id: s.id,
    name: s.name,
    lat: String(s.lat),
    lng: String(s.lng),
    orig: { name: s.name, lat: String(s.lat), lng: String(s.lng) },
  }))
}

function validate(form) {
  const e = { stops: {} }
  if (!form.code.trim()) e.code = 'Enter a route code, like R1.'
  if (!form.origin.trim()) e.origin = 'Enter the starting place.'
  if (!form.destination.trim()) e.destination = 'Enter the destination.'
  if (!form.headsign.trim()) e.headsign = 'Enter the direction label, like “Towards Malir”.'
  if (form.stops.length < 2) e.stopsTotal = 'A route needs at least 2 stops.'
  form.stops.forEach((s, i) => {
    const row = {}
    const lat = Number(s.lat)
    const lng = Number(s.lng)
    if (!s.name.trim()) row.name = 'Name needed'
    if (s.lat === '' || Number.isNaN(lat) || lat < LAT[0] || lat > LAT[1]) row.lat = `${LAT[0]} to ${LAT[1]}`
    if (s.lng === '' || Number.isNaN(lng) || lng < LNG[0] || lng > LNG[1]) row.lng = `${LNG[0]} to ${LNG[1]}`
    if (Object.keys(row).length) e.stops[i] = row
  })
  const ok = !e.code && !e.origin && !e.destination && !e.headsign && !e.stopsTotal && Object.keys(e.stops).length === 0
  return { ok, e }
}

function Field({ id, label, error, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="flex flex-col gap-1.5 text-[13px] font-semibold text-slate-700">
        {label}
        {children}
      </label>
      {hint && !error && <p className="mt-1 text-xs text-slate-600">{hint}</p>}
      <FieldError>{error}</FieldError>
    </div>
  )
}

function Editor({ initial, routeId }) {
  const navigate = useNavigate()
  const editing = Boolean(routeId)
  const [form, setForm] = useState(initial)
  const [selected, setSelected] = useState(0)
  const [map, setMap] = useState(null)
  const [errors, setErrors] = useState({ stops: {} })
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)
  const [busInput, setBusInput] = useState('')

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))
  const setStop = (i, patch) =>
    setForm((f) => ({ ...f, stops: f.stops.map((s, idx) => (idx === i ? { ...s, ...patch } : s)) }))

  function move(i, dir) {
    setForm((f) => {
      const stops = [...f.stops]
      const j = i + dir
      if (j < 0 || j >= stops.length) return f
      ;[stops[i], stops[j]] = [stops[j], stops[i]]
      return { ...f, stops }
    })
    setSelected(i + dir)
  }

  function addBus() {
    const code = busInput.trim().toUpperCase()
    if (!code) return
    if (!form.newBuses.includes(code) && !form.existingBuses.some((b) => b.code === code)) {
      setForm((f) => ({ ...f, newBuses: [...f.newBuses, code] }))
    }
    setBusInput('')
  }

  // Preview: only stops with valid coordinates are drawn. Clicking the map fills the selected row.
  const preview = useMemo(() => {
    const stops = form.stops
      .map((s, i) => ({ id: s.key, name: s.name || `Stop ${i + 1}`, lat: Number(s.lat), lng: Number(s.lng), number: i + 1, ok: s.lat !== '' && s.lng !== '' && !Number.isNaN(Number(s.lat)) && !Number(Number.isNaN(Number(s.lng))) }))
      .filter((s) => s.ok)
    return { id: 'preview', code: form.code || 'New', stops, buses: [] }
  }, [form.stops, form.code])

  async function save(e) {
    e.preventDefault()
    setFormError('')
    const { ok, e: found } = validate(form)
    setErrors(found)
    if (!ok) {
      setFormError('Check the fields marked in red.')
      return
    }
    setBusy(true)
    try {
      await api.saveRoute(
        {
          code: form.code,
          origin: form.origin,
          destination: form.destination,
          headsign: form.headsign,
          active: form.active,
          createReturnRoute: form.createReturnRoute,
          stops: form.stops.map((s) => {
            const unchanged = s.id && s.orig && s.orig.name === s.name && s.orig.lat === s.lat && s.orig.lng === s.lng
            return { id: unchanged ? s.id : undefined, name: s.name, lat: s.lat, lng: s.lng }
          }),
          newBusCodes: form.newBuses,
        },
        routeId,
      )
      navigate('/admin#routes')
    } catch (err) {
      setFormError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={save} noValidate className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[13px] text-slate-600">
            <Link to="/admin#routes" className="font-semibold text-blue-700">
              Routes
            </Link>{' '}
            / {editing ? 'Edit route' : 'Add route'}
          </div>
          <h1 className="mt-1 font-display text-[28px] font-bold tracking-tight">{editing ? `Edit route ${initial.code}` : 'Add route'}</h1>
        </div>
        <div className="flex gap-2.5">
          <Link to="/admin" className="flex h-11 items-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold">
            Cancel
          </Link>
          <button type="submit" disabled={busy} className="h-11 rounded-xl bg-blue-700 px-4 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-60">
            {busy ? 'Saving…' : 'Save route'}
          </button>
        </div>
      </div>
      <FormError>{formError}</FormError>

      <div className="flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 flex-[3_1_520px] flex-col gap-4">
          <section className={card}>
            <h2 className={`${h2} mb-3.5`}>Route details</h2>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3.5">
              <Field id="code" label="Route code" error={errors.code}>
                <input id="code" value={form.code} onChange={set('code')} className={`${input} ${errors.code ? 'border-red-600' : 'border-slate-300'}`} />
              </Field>
              <Field id="active" label="Status">
                <select id="active" value={form.active ? 'active' : 'inactive'} onChange={(e) => setForm((f) => ({ ...f, active: e.target.value === 'active' }))} className={`${input} border-slate-300`}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive (hidden from passengers)</option>
                </select>
              </Field>
              <Field id="origin" label="Origin" error={errors.origin}>
                <input id="origin" value={form.origin} onChange={set('origin')} className={`${input} ${errors.origin ? 'border-red-600' : 'border-slate-300'}`} />
              </Field>
              <Field id="destination" label="Destination" error={errors.destination}>
                <input id="destination" value={form.destination} onChange={set('destination')} className={`${input} ${errors.destination ? 'border-red-600' : 'border-slate-300'}`} />
              </Field>
            </div>
            <div className="mt-3.5">
              <Field id="headsign" label="Direction label shown to passengers" error={errors.headsign} hint="Appears on bus cards and map pins so people know where the bus is heading.">
                <input id="headsign" value={form.headsign} onChange={set('headsign')} className={`${input} ${errors.headsign ? 'border-red-600' : 'border-slate-300'}`} />
              </Field>
            </div>
            {!editing && (
              <label className="mt-3.5 flex min-h-11 items-center gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={form.createReturnRoute}
                  onChange={(e) => setForm((f) => ({ ...f, createReturnRoute: e.target.checked }))}
                  className="h-5 w-5 accent-blue-700"
                />
                Also create the return direction ({form.destination || 'destination'} to {form.origin || 'origin'})
              </label>
            )}
          </section>

          <section className={card}>
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <h2 className={h2}>Stops in order</h2>
              <span className="text-xs text-slate-600">Karachi range only</span>
            </div>
            <p className="mb-3 text-[13px] text-slate-600">
              The route line is drawn by joining these stops in order. Select a row, then click the map to fill its coordinates.
            </p>
            <FieldError>{errors.stopsTotal}</FieldError>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate-600">
                    <th className="w-8 py-1.5 pr-2 font-semibold">#</th>
                    <th className="p-2 font-semibold">Stop name</th>
                    <th className="w-28 p-2 font-semibold">Latitude</th>
                    <th className="w-28 p-2 font-semibold">Longitude</th>
                    <th className="w-36 py-1.5 pl-2 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {form.stops.map((s, i) => {
                    const err = errors.stops?.[i] ?? {}
                    const cell = (field, label) => (
                      <td className="p-2 align-top">
                        <input
                          aria-label={`Stop ${i + 1} ${label}`}
                          aria-invalid={err[field] ? true : undefined}
                          value={s[field]}
                          inputMode={field === 'name' ? 'text' : 'decimal'}
                          onFocus={() => setSelected(i)}
                          onChange={(e) => setStop(i, { [field]: e.target.value })}
                          className={`h-10 w-full rounded-lg border px-2.5 text-sm outline-none focus:border-blue-700 ${err[field] ? 'border-red-600' : 'border-slate-300'}`}
                        />
                        {err[field] && <span className="mt-0.5 block text-[11px] font-semibold text-red-700">{err[field]}</span>}
                      </td>
                    )
                    return (
                      <tr key={s.key} className={`border-t border-slate-200 ${selected === i ? 'bg-blue-50/60' : ''}`}>
                        <td className="py-2 pr-2 font-bold text-blue-700">{i + 1}</td>
                        {cell('name', 'name')}
                        {cell('lat', 'latitude')}
                        {cell('lng', 'longitude')}
                        <td className="space-x-1 whitespace-nowrap py-2 pl-2 text-right align-top">
                          <button type="button" aria-label={`Move stop ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)} className={iconBtn}>
                            &uarr;
                          </button>
                          <button type="button" aria-label={`Move stop ${i + 1} down`} disabled={i === form.stops.length - 1} onClick={() => move(i, 1)} className={iconBtn}>
                            &darr;
                          </button>
                          <button
                            type="button"
                            aria-label={`Remove stop ${i + 1}`}
                            onClick={() => {
                              setForm((f) => ({ ...f, stops: f.stops.filter((_, idx) => idx !== i) }))
                              setSelected((cur) => Math.max(0, Math.min(cur, form.stops.length - 2)))
                            }}
                            className={`${iconBtn} text-red-800`}
                          >
                            &times;
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <button
              type="button"
              onClick={() => {
                setForm((f) => ({ ...f, stops: [...f.stops, blank()] }))
                setSelected(form.stops.length)
              }}
              className="mt-3 h-11 rounded-[10px] border border-dashed border-blue-700 bg-blue-50 px-4 text-sm font-bold text-blue-700"
            >
              + Add stop
            </button>
          </section>

          <section className={card}>
            <h2 className={`${h2} mb-3`}>Buses on this route</h2>
            <div className="flex flex-wrap items-center gap-2">
              {form.existingBuses.map((b) => (
                <span key={b.id} className="inline-flex h-10 items-center rounded-full bg-blue-50 px-3.5 text-sm font-semibold text-blue-900">
                  {b.code}
                </span>
              ))}
              {form.newBuses.map((code) => (
                <span key={code} className="inline-flex h-10 items-center gap-1 rounded-full bg-blue-50 pl-3.5 pr-1.5 text-sm font-semibold text-blue-900">
                  {code} <span className="text-xs font-normal">(new)</span>
                  <button type="button" aria-label={`Remove ${code}`} onClick={() => setForm((f) => ({ ...f, newBuses: f.newBuses.filter((c) => c !== code) }))} className="flex h-7 w-7 items-center justify-center rounded-full text-lg">
                    &times;
                  </button>
                </span>
              ))}
              <input
                aria-label="New bus code"
                placeholder="BUS-110"
                value={busInput}
                onChange={(e) => setBusInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addBus()
                  }
                }}
                className="h-10 w-32 rounded-full border border-slate-300 px-3.5 text-sm"
              />
              <button type="button" onClick={addBus} className="h-10 rounded-full border border-dashed border-blue-700 bg-white px-3.5 text-sm font-bold text-blue-700">
                + Assign bus
              </button>
            </div>
          </section>
        </div>

        <section className={`${card} min-w-0 flex-[2_1_320px]`}>
          <h2 className={`${h2} mb-1`}>Map preview</h2>
          <p className="mb-3 text-[13px] text-slate-600">
            Click the map to fill the coordinates of the selected stop{form.stops[selected] ? ` (stop ${selected + 1})` : ''}.
          </p>
          <div className="relative h-[400px] overflow-hidden rounded-xl">
            <RouteMap
              routes={[preview]}
              activeRouteId="preview"
              stopMode="numbered"
              fitKey={`${editing}-${form.stops.length}`}
              onReady={setMap}
              onMapClick={({ lat, lng }) => {
                if (form.stops[selected]) setStop(selected, { lat: lat.toFixed(4), lng: lng.toFixed(4) })
              }}
              label="Preview of the route with numbered stops"
            />
            <ZoomButtons map={map} className="absolute right-2.5 top-2.5 z-[1000]" />
            <Attribution className="absolute bottom-2 right-2 z-[1000]" />
          </div>
        </section>
      </div>
    </form>
  )
}

export default function RouteForm() {
  const { id } = useParams()
  const { data, error, loading, reload } = useAsync(() => (id ? api.getRoute(id) : Promise.resolve(null)), [id])

  if (loading) return <Loading label="Loading route…" />
  if (error) return <ErrorState error={error} onRetry={reload} />

  const initial = data
    ? {
        code: data.code,
        origin: data.origin,
        destination: data.destination,
        headsign: data.headsign,
        active: data.active,
        createReturnRoute: false,
        stops: fromRoute(data),
        existingBuses: data.buses.map((b) => ({ id: b.id, code: b.code })),
        newBuses: [],
      }
    : {
        code: '',
        origin: '',
        destination: '',
        headsign: '',
        active: true,
        createReturnRoute: true,
        stops: [blank(), blank()],
        existingBuses: [],
        newBuses: [],
      }

  return <Editor key={id ?? 'new'} initial={initial} routeId={id} />
}
