import Icon from './Icon.jsx'

// Small confirmation that slides up in the corner. `toast` is { id, message } or null.
// The parent clears it after a few seconds.
export default function Toast({ toast }) {
  if (!toast) return null
  return (
    <div
      key={toast.id}
      role="status"
      className="toast-in fixed bottom-6 right-6 z-[3000] flex items-center gap-2.5 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-xl"
    >
      <Icon name="check" size={18} className="text-green-400" />
      {toast.message}
    </div>
  )
}
