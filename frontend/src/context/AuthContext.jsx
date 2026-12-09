import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import {
  clearStoredAuth,
  extractApiError,
  fetchCurrentUser,
  getStoredToken,
  getStoredUser,
  loginUser,
  logoutUser,
  registerUser,
  setStoredAuth,
} from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken())
  const [user, setUser] = useState(() => getStoredUser())
  const [isAuthLoading, setIsAuthLoading] = useState(() => Boolean(getStoredToken()))
  const [authNotice, setAuthNotice] = useState('')

  const clearAuthNotice = useCallback(() => setAuthNotice(''), [])

  useEffect(() => {
    let active = true
    const verifyExistingToken = async () => {
      const existingToken = getStoredToken()
      if (!existingToken) {
        if (active) setIsAuthLoading(false)
        return
      }
      try {
        const data = await fetchCurrentUser()
        if (active && data?.user) {
          setUser(data.user)
          setStoredAuth(existingToken, data.user)
        }
      } catch (err) {
        if (active) {
          clearStoredAuth()
          setToken('')
          setUser(null)
          setAuthNotice(extractApiError(err, 'Session expired. Please sign in again.'))
        }
      } finally {
        if (active) setIsAuthLoading(false)
      }
    }
    verifyExistingToken()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const handleExpired = (event) => {
      setToken('')
      setUser(null)
      if (event?.detail?.message) {
        setAuthNotice(event.detail.message)
      }
    }
    window.addEventListener('careerpilot:auth-expired', handleExpired)
    return () => window.removeEventListener('careerpilot:auth-expired', handleExpired)
  }, [])

  const login = useCallback(async (username, password) => {
    const data = await loginUser(username, password)
    setStoredAuth(data.token, data.user)
    setToken(data.token)
    setUser(data.user)
    setAuthNotice('')
    return data
  }, [])

  const register = useCallback(async (username, password) => {
    const data = await registerUser(username, password)
    setStoredAuth(data.token, data.user)
    setToken(data.token)
    setUser(data.user)
    setAuthNotice('')
    return data
  }, [])

  const logout = useCallback(async () => {
    await logoutUser()
    setToken('')
    setUser(null)
    setAuthNotice('')
  }, [])

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated: Boolean(token && user),
        isAuthLoading,
        authNotice,
        clearAuthNotice,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider')
  }
  return ctx
}
