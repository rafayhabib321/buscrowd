import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { api, USE_MOCKS } from '../api/index.js'
import { errorMessage } from '../api/errors.js'
import { FormError, PrimaryButton, TextField } from '../components/Form.jsx'
import Icon from '../components/Icon.jsx'
import { LogoMark } from '../components/Logo.jsx'
import { useAuth } from '../context/AuthContext.jsx'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validate(values, mode) {
  const errors = {}
  if (mode === 'request' && values.name.trim().length < 2) errors.name = 'Enter your full name.'
  if (!EMAIL.test(values.email.trim())) errors.email = 'Enter a valid email, like you@example.com.'
  if (mode === 'request') {
    if (values.password.length < 8) errors.password = 'Use at least 8 characters.'
  } else if (!values.password) {
    errors.password = 'Enter your password.'
  }
  return errors
}

export default function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [mode, setMode] = useState('login') // 'login' | 'request'
  const [values, setValues] = useState({ name: '', email: '', password: '', busCode: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/conductor'} replace />

  const set = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }))

  function switchMode(next) {
    setMode(next)
    setErrors({})
    setFormError('')
    setNotice('')
  }

  async function onSubmit(e) {
    e.preventDefault()
    setFormError('')
    setNotice('')
    const found = validate(values, mode)
    setErrors(found)
    if (Object.keys(found).length) return

    setBusy(true)
    try {
      if (mode === 'login') {
        const loggedIn = await login(values.email, values.password)
        const home = loggedIn.role === 'admin' ? '/admin' : '/conductor'
        const from = location.state?.from
        navigate(from?.startsWith(home) ? from : home, { replace: true })
      } else {
        const result = await api.register({
          name: values.name,
          email: values.email,
          password: values.password,
          busCode: values.busCode,
        })
        setNotice(result.message)
        setValues((v) => ({ ...v, password: '' }))
        setMode('login')
      }
    } catch (err) {
      if (err.fields) setErrors(err.fields)
      setFormError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <div className="relative isolate shrink-0 overflow-hidden rounded-b-[28px] bg-[linear-gradient(160deg,#1E40AF_0%,#1D4ED8_55%,#2563EB_100%)] px-6 pb-10 pt-14 text-white">
        <svg
          aria-hidden="true"
          viewBox="0 0 390 260"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 -z-10 h-full w-full"
        >
          <path d="M-10 200 C80 180 140 120 220 130 S340 80 400 40" stroke="#fff" strokeOpacity="0.16" strokeWidth="14" fill="none" />
          <path d="M-10 240 C100 220 180 190 260 200 S360 150 400 120" stroke="#fff" strokeOpacity="0.1" strokeWidth="10" fill="none" />
          <circle cx="300" cy="60" r="7" fill="#fff" fillOpacity="0.35" />
          <circle cx="220" cy="130" r="7" fill="#fff" fillOpacity="0.35" />
          <circle cx="90" cy="175" r="7" fill="#fff" fillOpacity="0.35" />
        </svg>
        <div className="flex items-center gap-2.5">
          <LogoMark size={44} className="!bg-white !text-blue-700" />
          <div className="font-display text-[26px] font-bold tracking-tight">BusCrowd</div>
        </div>
        <h1 className="mt-5 font-display text-[28px] font-bold leading-8 tracking-tight">
          Know the route.
          <br />
          Check the crowd.
        </h1>
      </div>

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3.5 px-6 py-6">
        <div role="tablist" aria-label="Account" className="grid grid-cols-2 rounded-xl bg-slate-200 p-1">
          {[
            ['login', 'Log in'],
            ['request', 'Request access'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              onClick={() => switchMode(id)}
              className={`h-11 rounded-[9px] text-[15px] ${
                mode === id ? 'bg-white font-bold text-slate-900 shadow-sm' : 'font-semibold text-slate-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {notice && (
          <div role="status" className="rounded-xl bg-green-50 px-3 py-2.5 text-[13px] font-semibold text-green-900">
            {notice} You can log in once it is approved.
          </div>
        )}

        {mode === 'request' && (
          <TextField
            id="name"
            label="Full name"
            autoComplete="name"
            value={values.name}
            onChange={set('name')}
            error={errors.name}
          />
        )}
        <TextField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={values.email}
          onChange={set('email')}
          error={errors.email}
        />
        <TextField
          id="password"
          label="Password"
          type="password"
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          placeholder={mode === 'login' ? 'Enter your password' : 'At least 8 characters'}
          value={values.password}
          onChange={set('password')}
          error={errors.password}
        />
        {mode === 'request' && (
          <TextField
            id="busCode"
            label="Bus you work on (optional)"
            placeholder="e.g. BUS-103"
            value={values.busCode}
            onChange={set('busCode')}
            hint="An admin picks your bus when they approve you."
          />
        )}

        <div className="flex items-start gap-2.5 rounded-xl bg-blue-50 px-3 py-2.5 text-[13px] leading-[18px] text-blue-900">
          <Icon name="shield" size={18} className="mt-px" />
          Conductor and admin accounts only. New conductor accounts are approved by an admin first.
        </div>

        <FormError>{formError}</FormError>

        <PrimaryButton busy={busy}>{mode === 'login' ? 'Log in' : 'Send access request'}</PrimaryButton>

        <Link
          to="/"
          className="flex h-12 items-center justify-center rounded-[14px] border border-slate-300 bg-white text-[15px] font-semibold"
        >
          I&rsquo;m a passenger, view routes
        </Link>
        <p className="text-center text-xs text-slate-600">
          Passengers don&rsquo;t need an account. Only conductors log in to update crowding.
        </p>

        {USE_MOCKS && (
          <p className="rounded-xl border border-dashed border-slate-300 p-3 text-xs leading-5 text-slate-700">
            <strong>Demo mode.</strong> Conductor: ahmed@buscrowd.demo · Admin: admin@buscrowd.demo · Password:
            demo1234
          </p>
        )}
      </form>
    </div>
  )
}
