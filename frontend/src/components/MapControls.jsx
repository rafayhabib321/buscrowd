import Icon from './Icon.jsx'

// Zoom + / - buttons (same look as the mockup). `map` is the Leaflet map instance.
export function ZoomButtons({ map, className = '' }) {
  return (
    <div
      className={`flex flex-col overflow-hidden rounded-xl bg-white shadow-[0_4px_14px_rgba(15,23,42,0.18)] ${className}`}
    >
      <button
        type="button"
        aria-label="Zoom in"
        onClick={() => map?.zoomIn()}
        className="h-11 w-11 border-b border-slate-200 text-[22px] font-medium hover:bg-slate-50"
      >
        +
      </button>
      <button
        type="button"
        aria-label="Zoom out"
        onClick={() => map?.zoomOut()}
        className="h-11 w-11 text-[22px] font-medium hover:bg-slate-50"
      >
        &minus;
      </button>
    </div>
  )
}

// OpenStreetMap asks for this credit on every map that uses its tiles.
export function Attribution({ className = '' }) {
  return (
    <a
      href="https://www.openstreetmap.org/copyright"
      target="_blank"
      rel="noreferrer"
      className={`rounded-md bg-white/85 px-1.5 py-0.5 text-[10px] text-slate-700 ${className}`}
    >
      &copy; OpenStreetMap contributors
    </a>
  )
}

// The honest note: there is no GPS, pins sit at the stop the conductor named.
export function ApproximateNote({ className = '' }) {
  return (
    <div
      className={`flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-slate-700 shadow-[0_2px_8px_rgba(15,23,42,0.1)] ${className}`}
    >
      <Icon name="info" size={13} />
      Positions are approximate, based on the conductor&rsquo;s last update
    </div>
  )
}
