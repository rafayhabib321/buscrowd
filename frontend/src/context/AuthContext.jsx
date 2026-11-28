import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { api } from '../api/index.js'
import { clearAuth, readAuth, saveAuth } from '../lib/authStorage.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readAuth()?.user ?? null)

  const login = useCallback(async (email, password) => {
    const { token, user: loggedIn } = await api.login(email, password)
    saveAuth({ token, user: loggedIn })
    setUser(loggedIn)
    return loggedIn
  }, [])

  const logout = useCallback(() => {
    clearAuth()
    setUser(null)
  }, [])

  const value = useMemo(() => ({ user, login, logout }), [user, login, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
