import L from 'leaflet'
import { LEVELS, OUTDATED_COLOR } from './crowd.js'
import { shortHeading } from './routes.js'

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

// Icons are cached so the SAME icon object is reused while nothing about the bus changed.
// That matters: react-leaflet only rebuilds a pin when its icon object changes, so
// the drop-in animation plays once when a pin appears or its status changes,
// and not again on every re-render or 45-second refresh.
const cache = new Map()

// The coloured bus pin from the mockup: rounded box with signal bars + bus number,
// a small tail pointing at the stop, and "to Malir" underneath.
// `shift` moves the pin sideways (in px) so buses near the same stop do not overlap.
// `fresh` adds a soft pulsing ring (updated in the last 10 minutes).
export function busIcon({ code, level, direction, outdated = false, fresh = false, shift = 0 }) {
  const key = `${code}|${level}|${direction}|${outdated}|${fresh}|${shift}`
  const hit = cache.get(key)
  if (hit) return hit

  const color = outdated ? OUTDATED_COLOR : LEVELS[level].color
  const filled = outdated ? 0 : LEVELS[level].bars
  const number = escapeHtml(String(code).replace(/^BUS-/i, ''))
  const bars = [6, 9, 12, 15]
    .map(
      (h, i) =>
        `<span style="width:4px;height:${h}px;border-radius:1px;background:#fff;opacity:${i < filled ? 1 : 0.35}"></span>`,
    )
    .join('')
  const heading = direction ? escapeHtml(shortHeading(direction)) : ''
  // Each pin lands a little after the one before it (0 to 350 ms, based on its code).
  const delay = ([...String(code)].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 6) * 70
  const ring = fresh && !outdated ? `<span class="pin-ring" style="background:${color}"></span>` : ''

  const html = `
    <div class="pin-drop" style="--d:${delay}ms;position:relative;width:60px;height:52px">
      ${ring}
      <div style="position:absolute;left:0;top:0;width:60px;height:26px;box-sizing:border-box;border-radius:9px;background:${color};border:2px solid #fff;box-shadow:0 2px 6px rgba(15,23,42,.3);display:flex;align-items:flex-end;gap:2px;padding:0 0 4px 8px;color:#fff;font:700 11px Inter,system-ui,sans-serif;line-height:1">
        ${bars}<span style="margin-left:4px;align-self:center">${number}</span>
      </div>
      <div style="position:absolute;left:25px;top:25px;width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:8px solid ${color}"></div>
      <div style="position:absolute;left:-20px;top:36px;width:100px;text-align:center;font:700 10px Inter,system-ui,sans-serif;color:#0f172a;-webkit-text-stroke:3px #fff;paint-order:stroke fill">${heading}</div>
    </div>`

  const icon = L.divIcon({
    className: 'bc-pin',
    html,
    iconSize: [60, 52],
    iconAnchor: [30 - shift, 34],
    popupAnchor: [shift, -34],
  })
  cache.set(key, icon)
  return icon
}

// Numbered stop circle, used on the route and admin preview maps.
const stopCache = new Map()
export function stopIcon(number, { terminal = false } = {}) {
  const key = `${number}|${terminal}`
  const hit = stopCache.get(key)
  if (hit) return hit
  const fill = terminal ? '#1D4ED8' : '#FFFFFF'
  const text = terminal ? '#FFFFFF' : '#1D4ED8'
  const html = `<div style="width:26px;height:26px;box-sizing:border-box;border-radius:999px;background:${fill};border:3px solid ${terminal ? '#fff' : '#1D4ED8'};box-shadow:0 1px 4px rgba(15,23,42,.35);display:flex;align-items:center;justify-content:center;color:${text};font:700 12px Inter,system-ui,sans-serif">${number}</div>`
  const icon = L.divIcon({ className: 'bc-pin', html, iconSize: [26, 26], iconAnchor: [13, 13], popupAnchor: [0, -14] })
  stopCache.set(key, icon)
  return icon
}

// "You are here" dot with a slow pulse.
export const userIcon = L.divIcon({
  className: 'bc-pin',
  html: '<div style="position:relative;width:40px;height:40px;border-radius:999px;background:rgba(29,78,216,.15);display:flex;align-items:center;justify-content:center"><span class="pin-ring-user"></span><div style="position:relative;width:16px;height:16px;border-radius:999px;background:#1D4ED8;border:3px solid #fff;box-shadow:0 1px 4px rgba(15,23,42,.35)"></div></div>',
  iconSize: [40, 40],
  iconAnchor: [20, 20],
})
