import { useCallback, useEffect, useState } from 'react'

// Saved routes live on the passenger's own device (localStorage). No account.
const KEY = 'buscrowd.saved'

function read() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

export function useSavedRoutes() {
  const [saved, setSaved] = useState(read)

  // Keep other tabs in sync.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === KEY) setSaved(read())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const toggle = useCallback((routeId) => {
    setSaved((current) => {
      const next = current.includes(routeId)
        ? current.filter((id) => id !== routeId)
        : [...current, routeId]
      try {
        localStorage.setItem(KEY, JSON.stringify(next))
      } catch {
        // storage blocked: still works for this visit
      }
      return next
    })
  }, [])

  return { saved, isSaved: (id) => saved.includes(id), toggle }
}
