import Icon from './Icon.jsx'
import { errorMessage } from '../api/errors.js'

// The three states every data screen needs: loading, error, empty.
export function Loading({ label = 'Loading…' }) {
  return (
    <div role="status" className="flex flex-col items-center gap-3 py-10 text-sm text-slate-600">
      <span
        aria-hidden="true"
        className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-blue-700"
      />
      {label}
    </div>
  )
}

// Grey placeholder cards shown while a list loads (feels faster than a spinner).
export function CardSkeletons({ count = 3 }) {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-2.5">
      <span className="sr-only">Loading…</span>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3">
          <div className="shimmer h-[42px] w-[42px] shrink-0 rounded-xl" />
          <div className="flex-1 space-y-2">
            <div className="shimmer h-4 w-2/3 rounded" />
            <div className="shimmer h-3 w-1/2 rounded" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function ErrorState({ error, onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 px-4 py-8 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-800">
        <Icon name="shieldAlert" size={24} />
      </div>
      <p className="max-w-xs text-sm text-slate-700">{errorMessage(error)}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="h-11 rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold hover:bg-slate-50"
        >
          Try again
        </button>
      )}
    </div>
  )
}

export function EmptyState({ icon = 'search', title, children }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <Icon name={icon} size={24} />
      </div>
      <h3 className="font-display text-base font-bold">{title}</h3>
      {children && <p className="max-w-xs text-sm text-slate-600">{children}</p>}
    </div>
  )
}

// Red text under a form field.
export function FieldError({ id, children }) {
  if (!children) return null
  return (
    <p id={id} role="alert" className="mt-1 text-xs font-semibold text-red-700">
      {children}
    </p>
  )
}
