// The server decides what time it is. We remember the gap between the server
// clock and this device, so "5 min ago" never depends on a wrong phone clock.
let offset = 0

export function syncClock(serverTimeIso) {
  const t = Date.parse(serverTimeIso)
  if (!Number.isNaN(t)) offset = t - Date.now()
}

export const now = () => Date.now() + offset

export function minutesSince(iso) {
  return Math.floor((now() - Date.parse(iso)) / 60000)
}

export function timeAgo(iso) {
  const m = minutesSince(iso)
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  return `${Math.floor(m / 60)} h ago`
}
