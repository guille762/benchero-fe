import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiClient } from '../api/apiClient'

const AUTH_KEY = 'benchero_auth'

interface AuthContextType {
  isAuthenticated: boolean
  login: (username: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(
    () => localStorage.getItem(AUTH_KEY) === 'true'
  )
  const navigate = useNavigate()

  // Si cualquier llamada a la API devuelve 401, cerrar sesión y redirigir
  useEffect(() => {
    const handleUnauthorized = () => {
      localStorage.removeItem(AUTH_KEY)
      setIsAuthenticated(false)
      navigate('/login', { replace: true })
    }
    window.addEventListener('auth:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized)
  }, [navigate])

  const login = async (username: string, password: string): Promise<void> => {
    await apiClient.post('/api/auth/login', { username, password })
    localStorage.setItem(AUTH_KEY, 'true')
    setIsAuthenticated(true)
  }

  const logout = async (): Promise<void> => {
    try {
      await apiClient.post('/api/auth/logout')
    } finally {
      localStorage.removeItem(AUTH_KEY)
      setIsAuthenticated(false)
      navigate('/login', { replace: true })
    }
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}
