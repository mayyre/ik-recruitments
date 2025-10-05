import React, { createContext, useContext, useEffect, useState } from 'react'
import api from '../api'

type AuthContextType = {
  token: string | null
  login: (username: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem('accessToken')
    } catch {
      return null
    }
  })

  useEffect(() => {
    // keep window convenience copy in sync for the api client
    ;(window as any).accessToken = token
  }, [token])

  const login = async (username: string, password: string) => {
    const res = await api.post('/api/auth/token/', { username, password })
    const access = res.data.access
    const refresh = res.data.refresh
    setToken(access)
    try {
      localStorage.setItem('accessToken', access)
      localStorage.setItem('refreshToken', refresh)
    } catch {}
  }

  const logout = () => {
    setToken(null)
    try {
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
    } catch {}
    ;(window as any).accessToken = null
  }

  return <AuthContext.Provider value={{ token, login, logout }}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
