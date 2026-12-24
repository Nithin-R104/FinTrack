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
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('All')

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
      setUsers(usersData || [])
    } catch (err) {
      setError(err.message || 'Failed to load administrator data')
    } finally {
      setLoading(false)
    }
  }

  async function handleToggleRole(targetUser) {
    const newRole = targetUser.role === 'admin' ? 'user' : 'admin'
    const confirmMessage =
      targetUser.id === currentUser.id
        ? 'Warning: You are demoting yourself from Admin to User. You will lose access to this Admin page. Continue?'
        : `Change role of "${targetUser.name}" to ${newRole.toUpperCase()}?`

    if (!window.confirm(confirmMessage)) return

    setProcessingId(targetUser.id)
    setActionMessage('')
    try {
      await apiRequest(`/admin/users/${targetUser.id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: newRole }),
      })
      setActionMessage(`Updated ${targetUser.name} to ${newRole.toUpperCase()}.`)
      await loadAdminData()
      if (targetUser.id === currentUser.id) {
        await refreshUser()
      }
    } catch (err) {
      setError(err.message || 'Failed to update role')
    } finally {
      setProcessingId(null)
    }
  }

  const filteredUsers = users.filter((u) => {
    const q = search.toLowerCase()
    const matchesSearch =
      (u.name || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q)
    const matchesRole =
      roleFilter === 'All' || (u.role || 'user').toLowerCase() === roleFilter
    return matchesSearch && matchesRole
  })

  const adminCount = stats?.roleDistribution?.admin ?? users.filter((u) => u.role === 'admin').length
  const standardCount = stats?.roleDistribution?.user ?? users.filter((u) => u.role !== 'admin').length

  return (
    <div>
      <header className="ft-page-head">
        <div>
          <h1>Admin Portal</h1>
          <p>Manage users and access across FinTrack.</p>
        </div>
        <div className="ft-head-right">
          <button type="button" className="ft-btn-outline" onClick={loadAdminData} disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </header>

      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          gap: '12px',
          paddingBottom: '18px',
          marginBottom: '22px',
          borderBottom: '1px solid var(--ft-rule)',
          fontSize: '13px',
          color: 'var(--ft-muted)',
        }}
      >
        <span className="ft-micro-label">ADMIN ONLY</span>
        <span>This workspace is visible only to administrators.</span>
      </div>

      {actionMessage && <div className="ft-notice">{actionMessage}</div>}
      {error && <div className="ft-error" role="alert">{error}</div>}

      <section className="ft-kpi-strip">
        <div className="ft-kpi-cell">
          <span className="ft-micro-muted">TOTAL USERS</span>
          <div className="ft-kpi-value">{stats ? stats.totalUsers : users.length}</div>
          <div className="ft-kpi-sub">
            {adminCount} admins · {standardCount} standard users
          </div>
        </div>
        <div className="ft-kpi-cell">
          <span className="ft-micro-label">ADMINISTRATORS</span>
          <div className="ft-kpi-value green">{adminCount}</div>
          <div className="ft-kpi-sub">Elevated access</div>
        </div>
        <div className="ft-kpi-cell">
          <span className="ft-micro-muted">STANDARD USERS</span>
          <div className="ft-kpi-value">{standardCount}</div>
          <div className="ft-kpi-sub">Personal workspaces</div>
        </div>
        <div className="ft-kpi-cell">
          <span className="ft-micro-label">LINKED ACCOUNTS</span>
          <div className="ft-kpi-value green">{stats ? stats.totalAccounts : '—'}</div>
          <div className="ft-kpi-sub">All registered accounts</div>
        </div>
      </section>

      <div className="ft-filter-bar" style={{ marginTop: '12px' }}>
        <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 600 }}>User directory</h2>
        <div className="ft-filter-left">
          <input
            type="text"
            className="ft-input"
            placeholder="Search users"
            style={{ width: '210px' }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="ft-select"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="All">All roles</option>
            <option value="admin">Administrator</option>
            <option value="user">Standard</option>
          </select>
        </div>
      </div>

      <div className="ft-table-wrap">
        <table className="ft-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th className="right">Access</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="ft-td-muted">Loading directory...</td>
              </tr>
            ) : filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={5} className="ft-td-muted">No matching users found.</td>
              </tr>
            ) : (
              filteredUsers.map((u) => {
                const isAdmin = u.role === 'admin'
                const isCurrent = u.id === currentUser?.id
                return (
                  <tr key={u.id}>
                    <td className="ft-td-primary">
                      {u.name}
                      {isCurrent && (
                        <span style={{ marginLeft: '6px', fontSize: '11px', color: 'var(--ft-green)' }}>
                          (You)
                        </span>
                      )}
                    </td>
                    <td className="ft-td-muted">{u.email}</td>
                    <td className="ft-td-muted">{isAdmin ? 'Administrator' : 'Standard'}</td>
                    <td style={{ color: 'var(--ft-green)', fontWeight: 500 }}>Active</td>
                    <td className="right">
                      <button
                        type="button"
                        className="ft-link-action"
                        disabled={processingId === u.id}
                        onClick={() => handleToggleRole(u)}
                      >
                        {processingId === u.id
                          ? 'Updating...'
                          : isAdmin
                            ? 'Demote'
                            : 'Make admin'}
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="ft-table-footer">
        <span>Showing {filteredUsers.length} of {users.length} users</span>
      </div>
    </div>
  )
}
