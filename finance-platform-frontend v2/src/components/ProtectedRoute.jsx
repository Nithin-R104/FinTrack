import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function ProtectedRoute({ children }) {
  const { user, token, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', fontFamily: 'Inter, sans-serif' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '28px', marginBottom: '12px' }}>🔒</div>
          <div style={{ fontSize: '16px', color: '#6b7280' }}>Verifying session...</div>
        </div>
      </div>
    )
  }

  if (!token || !user) {
    return <Navigate to="/login" replace />
  }

  return children
}

export function AdminRoute({ children }) {
  const { user, token, loading, isAdmin } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', fontFamily: 'Inter, sans-serif' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '28px', marginBottom: '12px' }}>🛡️</div>
          <div style={{ fontSize: '16px', color: '#6b7280' }}>Checking administrator permissions...</div>
        </div>
      </div>
    )
  }

  if (!token || !user) {
    return <Navigate to="/login" replace />
  }

  if (!isAdmin) {
    return (
      <div style={{
        maxWidth: '600px',
        margin: '60px auto',
        padding: '36px',
        background: '#fff',
        borderRadius: '16px',
        boxShadow: '0 10px 25px rgba(0,0,0,0.05)',
        textAlign: 'center',
        border: '1px solid #fee2e2'
      }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>🚫</div>
        <h2 style={{ color: '#991b1b', margin: '0 0 10px' }}>403 - Access Forbidden</h2>
        <p style={{ color: '#4b5563', lineHeight: '1.6', marginBottom: '20px' }}>
          This page requires <strong>Administrator</strong> privileges.
        </p>
        <div style={{
          background: '#fef2f2',
          padding: '14px',
          borderRadius: '8px',
          marginBottom: '24px',
          fontSize: '14px',
          color: '#b91c1c'
        }}>
          Current Role: <strong style={{ textTransform: 'uppercase' }}>{user.role || 'USER'}</strong>
        </div>
        <a
          href="/dashboard"
          style={{
            display: 'inline-block',
            background: '#635bff',
            color: 'white',
            padding: '12px 24px',
            borderRadius: '8px',
            textDecoration: 'none',
            fontWeight: '600',
            fontSize: '14px'
          }}
        >
          Return to Dashboard
        </a>
      </div>
    )
  }

  return children
}
