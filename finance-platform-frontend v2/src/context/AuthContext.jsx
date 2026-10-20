import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { apiRequest } from '../api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token'))
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null')
    } catch {
      return null
    }
  })
  const [loading, setLoading] = useState(true)

  // Fetch authenticated user info on boot / token change
  const refreshUser = useCallback(async () => {
    const currentToken = localStorage.getItem('token')
    if (!currentToken) {
      setUser(null)
      setLoading(false)
      return null
    }

    try {
      const userData = await apiRequest('/me')
      setUser(userData)
      localStorage.setItem('user', JSON.stringify(userData))
      return userData
    } catch (err) {
      console.warn('Authentication token verification failed:', err.message)
      // Token is invalid, expired, or revoked
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      setToken(null)
      setUser(null)
      return null
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshUser()
  }, [refreshUser])

  async function login(email, password) {
    const data = await apiRequest('/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })

    localStorage.setItem('token', data.token)
    localStorage.setItem('user', JSON.stringify(data.user))
    setToken(data.token)
    setUser(data.user)
    return data
  }

  async function signup(name, email, password, role = 'user') {
    const data = await apiRequest('/users', {
      method: 'POST',
      body: JSON.stringify({
        name,
        email,
        password_hash: password,
        role,
      }),
    })

    if (data.token) {
      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify(data))
      setToken(data.token)
      setUser(data)
    }
    return data
  }

  async function logout() {
    try {
      await apiRequest('/logout', { method: 'POST' })
    } catch {
      // Proceed with local logout regardless of network/server error
    } finally {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      setToken(null)
      setUser(null)
    }
  }

  const isAdmin = user?.role === 'admin'

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        loading,
        isAdmin,
        login,
        signup,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
