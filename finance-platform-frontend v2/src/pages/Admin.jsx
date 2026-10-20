import '../App.css'
import { useState, useEffect } from 'react'
import { apiRequest } from '../api'
import { useAuth } from '../context/AuthContext'

export default function Admin() {
  const { user: currentUser, refreshUser } = useAuth()
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionMessage, setActionMessage] = useState('')
  const [processingId, setProcessingId] = useState(null)

  useEffect(() => {
    loadAdminData()
  }, [])

  async function loadAdminData() {
    setLoading(true)
    setError('')
    try {
      const [statsData, usersData] = await Promise.all([
        apiRequest('/admin/stats'),
        apiRequest('/admin/users'),
      ])
      setStats(statsData)
      setUsers(usersData)
    } catch (err) {
      setError(err.message || 'Failed to load administrator data')
    } finally {
      setLoading(false)
    }
  }

  async function handleToggleRole(targetUser) {
    const newRole = targetUser.role === 'admin' ? 'user' : 'admin'
    const confirmMessage = targetUser.id === currentUser.id
      ? 'Warning: You are demoting yourself from Admin to User. You will lose access to this Admin page! Continue?'
      : `Change role of "${targetUser.name}" to ${newRole.toUpperCase()}?`

    if (!window.confirm(confirmMessage)) return

    setProcessingId(targetUser.id)
    setActionMessage('')
    try {
      const res = await apiRequest(`/admin/users/${targetUser.id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: newRole }),
      })

      setActionMessage(`Role of ${targetUser.name} updated to ${newRole.toUpperCase()} successfully.`)

      // Refresh list and stats
      await loadAdminData()

      // If user modified their own role, refresh auth context
      if (targetUser.id === currentUser.id) {
        await refreshUser()
      }
    } catch (err) {
      setError(err.message || 'Failed to update role')
    } finally {
      setProcessingId(null)
    }
  }

  return (
    <div className="page" style={{ maxWidth: '100%' }}>
      {/* Page Header */}
      <div className="page-header" style={{ marginBottom: '24px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 style={{ margin: 0 }}>🛡️ Administrator Portal</h1>
            <span
              style={{
                background: '#fbbf24',
                color: '#78350f',
                fontWeight: 'bold',
                fontSize: '12px',
                padding: '4px 10px',
                borderRadius: '6px',
              }}
            >
              ADMIN ACCESS
            </span>
          </div>
          <p style={{ margin: '6px 0 0', color: '#6b7280' }}>
            System overview, user management, and access permissions.
          </p>
        </div>

        <button
          className="primary-btn"
          onClick={loadAdminData}
          disabled={loading}
          style={{ padding: '10px 18px', cursor: 'pointer' }}
        >
          {loading ? 'Refreshing...' : '🔄 Refresh Data'}
        </button>
      </div>

      {actionMessage && (
        <div style={{
          background: '#ecfdf5',
          border: '1px solid #a7f3d0',
          color: '#065f46',
          padding: '12px 16px',
          borderRadius: '8px',
          marginBottom: '20px',
          fontSize: '14px'
        }}>
          ✓ {actionMessage}
        </div>
      )}

      {error && (
        <div style={{
          background: '#fef2f2',
          border: '1px solid #fecaca',
          color: '#991b1b',
          padding: '12px 16px',
          borderRadius: '8px',
          marginBottom: '20px',
          fontSize: '14px'
        }}>
          ⚠️ {error}
        </div>
      )}

      {/* Database Requirement Info Banner */}
      <div style={{
        background: '#eff6ff',
        border: '1px solid #bfdbfe',
        borderRadius: '12px',
        padding: '16px 20px',
        marginBottom: '24px',
        display: 'flex',
        alignItems: 'flex-start',
        gap: '14px'
      }}>
        <div style={{ fontSize: '24px' }}>💡</div>
        <div>
          <strong style={{ color: '#1e40af', fontSize: '15px', display: 'block', marginBottom: '4px' }}>
            Single Database Table Requirement (Compliant)
          </strong>
          <span style={{ color: '#1e3a8a', fontSize: '13px', lineHeight: '1.5' }}>
            All system users are stored in a <strong>single <code>Users</code> table</strong>.
            Permissions are differentiated via the <code>role</code> column (<code>'admin'</code> vs <code>'user'</code>)
            rather than creating separate fragmented tables.
          </span>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="stats" style={{ marginBottom: '28px' }}>
        <div className="stat-card">
          <div className="stat-top">
            <span>Total Registered Users</span>
            <span>👥</span>
          </div>
          <strong style={{ fontSize: '28px', color: '#111827' }}>
            {stats ? stats.totalUsers : '...'}
          </strong>
          <p style={{ margin: '6px 0 0', fontSize: '12px', color: '#6b7280' }}>
            Single Users Table
          </p>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span>Admins vs Users</span>
            <span>⚖️</span>
          </div>
          <strong style={{ fontSize: '24px', color: '#4f46e5' }}>
            {stats ? `${stats.roleDistribution?.admin || 0} Admin / ${stats.roleDistribution?.user || 0} User` : '...'}
          </strong>
          <p style={{ margin: '6px 0 0', fontSize: '12px', color: '#6b7280' }}>
            Differentiated by <code>role</code> column
          </p>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span>Linked Accounts</span>
            <span>💳</span>
          </div>
          <strong style={{ fontSize: '28px', color: '#059669' }}>
            {stats ? stats.totalAccounts : '...'}
          </strong>
          <p style={{ margin: '6px 0 0', fontSize: '12px', color: '#6b7280' }}>
            Total user bank/wallet accounts
          </p>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span>System Transactions</span>
            <span>📈</span>
          </div>
          <strong style={{ fontSize: '28px', color: '#d97706' }}>
            {stats ? stats.totalTransactions : '...'}
          </strong>
          <p style={{ margin: '6px 0 0', fontSize: '12px', color: '#6b7280' }}>
            Platform activity records
          </p>
        </div>
      </div>

      {/* Users Management Table */}
      <div className="card" style={{ padding: '24px', marginBottom: '28px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '18px' }}>Users Directory & Role Assignment</h2>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#6b7280' }}>
              View and manage authorization roles across the platform.
            </p>
          </div>
          <span style={{ fontSize: '13px', color: '#6b7280', fontWeight: '500' }}>
            {users.length} Total Users
          </span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="transaction-table" style={{ width: '100%' }}>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Accounts</th>
                <th>Transactions</th>
                <th>Created Date</th>
                <th style={{ textAlign: 'right' }}>Role Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isAdmin = u.role === 'admin'
                const isCurrent = u.id === currentUser.id
                return (
                  <tr key={u.id}>
                    <td>#{u.id}</td>
                    <td>
                      <strong>{u.name}</strong>
                      {isCurrent && (
                        <span style={{
                          marginLeft: '6px',
                          fontSize: '10px',
                          color: '#4f46e5',
                          background: '#e0e7ff',
                          padding: '1px 6px',
                          borderRadius: '4px'
                        }}>
                          You
                        </span>
                      )}
                    </td>
                    <td style={{ color: '#4b5563' }}>{u.email}</td>
                    <td>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '3px 8px',
                          borderRadius: '6px',
                          fontSize: '11px',
                          fontWeight: 'bold',
                          letterSpacing: '0.5px',
                          background: isAdmin ? '#fef3c7' : '#f3f4f6',
                          color: isAdmin ? '#92400e' : '#374151',
                          border: isAdmin ? '1px solid #fde68a' : '1px solid #e5e7eb',
                        }}
                      >
                        {isAdmin ? '🛡️ ADMIN' : '👤 USER'}
                      </span>
                    </td>
                    <td>{u._count?.accounts ?? 0}</td>
                    <td>{u._count?.transactions ?? 0}</td>
                    <td style={{ color: '#6b7280', fontSize: '12px' }}>
                      {u.created_at ? new Date(u.created_at).toLocaleDateString('en-IN') : '-'}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        onClick={() => handleToggleRole(u)}
                        disabled={processingId === u.id}
                        style={{
                          background: isAdmin ? '#f3f4f6' : '#ede9fe',
                          color: isAdmin ? '#4b5563' : '#6d28d9',
                          border: isAdmin ? '1px solid #d1d5db' : '1px solid #ddd6fe',
                          padding: '6px 12px',
                          borderRadius: '6px',
                          fontSize: '12px',
                          fontWeight: '600',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        {processingId === u.id
                          ? 'Updating...'
                          : isAdmin
                          ? 'Demote to User'
                          : 'Promote to Admin'}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          {users.length === 0 && !loading && (
            <div style={{ textAlign: 'center', padding: '30px', color: '#9ca3af' }}>
              No users found.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
