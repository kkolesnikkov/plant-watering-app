import { useCallback, useEffect, useRef, useState } from 'react'
import type { AuthUser } from '../types'
import {
  checkSupabaseSession,
  loginUser,
  logoutUser,
  registerUser,
  supabaseSignIn,
  supabaseSignOut,
} from '../lib/auth'
import { currentUser } from '../lib/auth'

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(() => currentUser())
  const hasSupabaseChecked = useRef(false)

  // On mount: try to restore a Supabase session (handles OAuth redirect).
  // Falls back to the local session already checked by useState initialiser.
  useEffect(() => {
    if (hasSupabaseChecked.current) return
    hasSupabaseChecked.current = true

    let cancelled = false
    checkSupabaseSession().then((supabaseUser) => {
      if (cancelled) return
      if (supabaseUser) {
        // Supabase session took priority — local currentUser() returned null.
        setUser(supabaseUser)
      }
      // If supabaseUser is null, the local session (already in state) is used.
    })

    return () => {
      cancelled = true
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    setUser(await loginUser(email, password))
  }, [])

  const register = useCallback(async (email: string, password: string) => {
    setUser(await registerUser(email, password))
  }, [])

  const googleLogin = useCallback(async () => {
    await supabaseSignIn()
    // Browser redirects to Google consent → back → useEffect restores session.
  }, [])

  const logout = useCallback(() => {
    // Detect provider to choose the right sign-out path.
    if (user?.provider === 'google') {
      supabaseSignOut()
    } else {
      logoutUser()
    }
    setUser(null)
  }, [user])

  return { user, login, register, logout, googleLogin }
}
