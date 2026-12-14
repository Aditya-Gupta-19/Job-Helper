import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

const SESSION_MAX_AGE_MS = 60 * 60 * 1000 // 1 hour

export function useAuth() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session && isSessionExpired(session)) {
        supabase.auth.signOut()
        setUser(null)
      } else {
        setUser(session?.user ?? null)
      }
      setLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session && isSessionExpired(session)) {
        supabase.auth.signOut()
        setUser(null)
        return
      }
      setUser(session?.user ?? null)
    })

    // Check session expiry every 60 seconds
    const interval = setInterval(async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (session && isSessionExpired(session)) {
        await supabase.auth.signOut()
        setUser(null)
      }
    }, 60_000)

    return () => {
      subscription.unsubscribe()
      clearInterval(interval)
    }
  }, [])

  const signIn = useCallback(async () => {
    localStorage.setItem('jh_login_at', String(Date.now()))
    return supabase.auth.signInWithOAuth({ provider: 'google' })
  }, [])
  const signOut = useCallback(async () => {
    localStorage.removeItem('jh_login_at')
    return supabase.auth.signOut()
  }, [])

  return { user, loading, signIn, signOut }
}

function isSessionExpired(session) {
  if (!session) return true
  // Check JWT exp claim
  const exp = session.expires_at
  if (exp && Date.now() / 1000 > exp) return true
  // Check custom 1-hour window from login time
  const loginTime = localStorage.getItem('jh_login_at')
  if (loginTime && Date.now() - Number(loginTime) > SESSION_MAX_AGE_MS) return true
  // First login — record the timestamp
  if (!loginTime) localStorage.setItem('jh_login_at', String(Date.now()))
  return false
}
