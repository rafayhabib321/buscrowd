import { FieldError } from './States.jsx'

const base =
  'w-full rounded-xl border bg-white px-3.5 text-[15px] text-slate-900 outline-none placeholder:text-slate-500 focus:border-blue-700'

// Labelled text input with an error message under it.
export function TextField({ id, label, error, hint, className = '', ...input }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="flex flex-col gap-1.5 text-[13px] font-semibold text-slate-700">
        {label}
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={`h-[50px] ${base} ${error ? 'border-red-600' : 'border-slate-300'}`}
          {...input}
        />
      </label>
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1 text-xs font-normal text-slate-600">
          {hint}
        </p>
      )}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  )
}

export function SelectField({ id, label, error, hint, children, className = '', ...select }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="flex flex-col gap-1.5 text-[13px] font-semibold text-slate-700">
        {label}
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`h-12 ${base} font-semibold disabled:bg-slate-100 disabled:text-slate-700 ${
            error ? 'border-red-600' : 'border-slate-300'
          }`}
          {...select}
        >
          {children}
        </select>
      </label>
      {hint && !error && <p className="mt-1 text-xs font-normal text-slate-600">{hint}</p>}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  )
}

// Big blue submit button with a busy state.
export function PrimaryButton({ busy, children, className = '', ...props }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className={`flex h-[52px] w-full items-center justify-center gap-2 rounded-[14px] bg-blue-700 text-base font-bold text-white shadow-[0_8px_18px_rgba(29,78,216,0.28)] hover:bg-blue-800 disabled:opacity-60 ${className}`}
      {...props}
    >
      {busy && (
        <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
      )}
      {children}
    </button>
  )
}

// Red box for errors that are not tied to one field (wrong password, server down).
export function FormError({ children }) {
  if (!children) return null
  return (
    <div role="alert" className="rounded-xl bg-red-50 px-3 py-2.5 text-[13px] font-semibold text-red-800">
      {children}
    </div>
  )
}
