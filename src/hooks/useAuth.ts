import { useCallback, useState } from 'react'
import type { AuthUser } from '../types'
import { currentUser, loginUser, logoutUser, registerUser } from '../lib/auth'

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(() => currentUser())

  const login = useCallback(async (email: string, password: string) => {
    setUser(await loginUser(email, password))
  }, [])

  const register = useCallback(async (email: string, password: string) => {
    setUser(await registerUser(email, password))
  }, [])

  const logout = useCallback(() => {
    logoutUser()
    setUser(null)
  }, [])

  return { user, login, register, logout }
}
