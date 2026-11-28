import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { api } from '../../api/index.js'
import { errorMessage } from '../../api/errors.js'
import ConductorHeader from '../../components/ConductorHeader.jsx'
import { CrowdLabel } from '../../components/CrowdBars.jsx'
import { FormError } from '../../components/Form.jsx'
import Icon from '../../components/Icon.jsx'
import RouteStrip from '../../components/RouteStrip.jsx'
import { now } from '../../lib/clock.js'
import { LEVELS } from '../../lib/crowd.js'

const RING = 2 * Math.PI * 10 // circumference of the undo countdown ring

const TONES = {
  empty: 'bg-green-50',
  half: 'bg-yellow-50',
  full: 'bg-orange-50',
  overloaded: 'bg-red-50',
}

// Screen 03: confirmation after publishing, with the 60-second undo window.
export default function Sent() {
  const { state } = useLocation()
  const navigate = useNavigate()
  const update = state?.update
  const [secondsLeft, setSecondsLeft] = useState(() =>
    update ? Math.max(0, Math.ceil((Date.parse(update.undoUntil) - now()) / 1000)) : 0,
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!update) return undefined
    const timer = setInterval(() => {
      setSecondsLeft(Math.max(0, Math.ceil((Date.parse(update.undoUntil) - now()) / 1000)))
    }, 500)
    return () => clearInterval(timer)
  }, [update])

  // Opened directly (refresh or bookmark): there is nothing to confirm.
  if (!update) return <Navigate to="/conductor" replace />

  const { route, busCode } = state
  const level = update.level

  async function undo() {
    setBusy(true)
    setError('')
    try {
      await api.undoUpdate(update.id)
      navigate('/conductor', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
      if (err.code === 'UNDO_EXPIRED') setSecondsLeft(0)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <ConductorHeader />
      <div className="flex flex-col items-center gap-3 px-5 pt-8 text-center">
        <div className="ring-pop flex h-[88px] w-[88px] items-center justify-center rounded-full bg-green-100">
          <div className="ring-pop flex h-[60px] w-[60px] items-center justify-center rounded-full bg-green-700 text-white [animation-delay:0.1s]">
            <svg
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path className="draw-check" d="M5 12l5 5 9-10" />
            </svg>
          </div>
        </div>
        <h1 role="status" className="font-display text-[28px] font-bold tracking-tight">
          Update published
        </h1>
        <p className="text-[15px] leading-[22px] text-slate-600">Passengers on {route.code} can see this now.</p>
      </div>

      <div className="mx-5 mt-6 overflow-hidden rounded-[20px] border border-slate-200 bg-white shadow-[0_8px_22px_rgba(15,23,42,0.08)]">
        <RouteStrip stops={route.stops} nearStopId={update.nearStop.id} height={110} label={`${busCode} near ${update.nearStop.name}`} />
        <div className="flex flex-col gap-2.5 px-4 py-3.5">
          <div>
            <div className="text-base font-bold">
              {busCode} · {route.code} {route.origin} to {route.destination}
            </div>
            <div className="mt-0.5 text-xs text-slate-600">Near {update.nearStop.name} · just now</div>
          </div>
          <div className={`flex items-center justify-between rounded-xl px-3 py-2.5 ${TONES[level]}`}>
            <span className="text-[13px] text-slate-700">Crowding shown to passengers</span>
            <CrowdLabel level={level} />
          </div>
        </div>
      </div>

      <div className="mx-5 mt-4 flex items-center gap-2.5 rounded-xl bg-blue-50 px-3 py-2.5 text-[13px] leading-[18px] text-blue-900">
        <Icon name="clock" size={18} />
        Update again when crowding changes ({LEVELS[level].label} now).
      </div>

      <div className="mt-auto flex flex-col gap-2.5 px-5 pb-7 pt-6">
        <FormError>{error}</FormError>
        <Link
          to="/conductor"
          replace
          className="flex h-[54px] items-center justify-center rounded-2xl bg-blue-700 text-base font-bold text-white shadow-[0_8px_18px_rgba(29,78,216,0.32)]"
        >
          Back to dashboard
        </Link>
        {secondsLeft > 0 ? (
          <button
            type="button"
            onClick={undo}
            disabled={busy}
            className="flex h-12 items-center justify-center gap-2.5 rounded-[14px] border border-slate-300 bg-white text-[15px] font-semibold disabled:opacity-60"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" className="-rotate-90">
              <circle cx="12" cy="12" r="10" fill="none" stroke="#E2E8F0" strokeWidth="3" />
              <circle
                cx="12"
                cy="12"
                r="10"
                fill="none"
                stroke="#1D4ED8"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={RING}
                strokeDashoffset={RING * (1 - secondsLeft / 60)}
                style={{ transition: 'stroke-dashoffset 0.5s linear' }}
              />
            </svg>
            Undo, I tapped the wrong level ({secondsLeft}s)
          </button>
        ) : (
          <p className="text-center text-xs text-slate-600">Undo is only possible for 60 seconds after publishing.</p>
        )}
      </div>
    </>
  )
}
