// Keeps the login (token + user) in localStorage so a refresh does not log
// the conductor out. Wrapped in try/catch because storage can be blocked.
const KEY = 'buscrowd.auth'

export function readAuth() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? null
  } catch {
    return null
  }
}

export function saveAuth(auth) {
  try {
    localStorage.setItem(KEY, JSON.stringify(auth))
  } catch {
    // storage unavailable: the session just will not survive a refresh
  }
}

export function clearAuth() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // ignore
  }
}

export const getToken = () => readAuth()?.token ?? null
