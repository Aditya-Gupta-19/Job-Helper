import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useAuth } from '../hooks/useAuth'
import api from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const { user, loading: authLoading, signIn, signOut } = useAuth()
  const [settings, setSettings] = useState(null)
  const [settingsLoading, setSettingsLoading] = useState(false)
  const [settingsError, setSettingsError] = useState(false)

  const fetchSettings = useCallback(async () => {
    if (!user) {
      setSettings(null)
      setSettingsError(false)
      return
    }
    setSettingsLoading(true)
    setSettingsError(false)
    try {
      const res = await api.get('/auth/me')
      setSettings(res.data)
    } catch {
      setSettingsError(true)
    } finally {
      setSettingsLoading(false)
    }
  }, [user])

  useEffect(() => { fetchSettings() }, [fetchSettings])

  const refreshSettings = useCallback(async () => {
    const res = await api.get('/auth/me')
    setSettings(res.data)
    setSettingsError(false)
  }, [])

  const loading = authLoading || settingsLoading

  return (
    <AuthContext.Provider value={{ user, settings, loading, settingsError, signIn, signOut, refreshSettings, retrySettings: fetchSettings }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuthContext = () => useContext(AuthContext)
