import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function Sidebar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout, isAdmin } = useAuth()

  async function handleLogout() {
    await logout()
    navigate('/login')
  }

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : 'U'
  const roleName = (user?.role || 'user').toUpperCase()

  return (
    <aside className="sidebar">
      <div className="logo">
        <div className="logo-icon">₹</div>
        <div>
          <h2>FinTrack</h2>
          <span>Personal Finance</span>
        </div>
      </div>

      <nav>
        <div className="nav-section">MENU</div>

        <Link
          to="/dashboard"
          className={location.pathname === '/dashboard' ? 'nav-item active' : 'nav-item'}
        >
          <span>▦</span>
          Dashboard
        </Link>

        <Link
          to="/transactions"
          className={location.pathname === '/transactions' ? 'nav-item active' : 'nav-item'}
        >
          <span>↔</span>
          Transactions
        </Link>

        <Link
          to="/budgets"
          className={location.pathname === '/budgets' ? 'nav-item active' : 'nav-item'}
        >
          <span>◫</span>
          Budgets
        </Link>

        <Link
          to="/savings-goals"
          className={location.pathname === '/savings-goals' ? 'nav-item active' : 'nav-item'}
        >
          <span>◎</span>
          Savings Goals
        </Link>

        <Link
          to="/upload"
          className={location.pathname === '/upload' ? 'nav-item active' : 'nav-item'}
        >
          <span>↑</span>
          Upload
        </Link>

        <Link
          to="/reports"
          className={location.pathname === '/reports' ? 'nav-item active' : 'nav-item'}
        >
          <span>▤</span>
          Reports
        </Link>

        {/* ROLE-BASED MENU ACCESS: Admin Panel only visible to Admin users */}
        {isAdmin && (
          <>
            <div className="nav-section" style={{ color: '#fbbf24', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>🛡️</span> ADMIN ACCESS
            </div>

            <Link
              to="/admin"
              className={location.pathname === '/admin' ? 'nav-item active' : 'nav-item'}
              style={{
                borderLeft: location.pathname === '/admin' ? '3px solid #fbbf24' : '3px solid transparent',
              }}
            >
              <span>⚙</span>
              Admin Portal
            </Link>
          </>
        )}

        <div className="nav-section">AI TOOLS</div>

        <Link
          to="/advisor"
          className={
            location.pathname === '/advisor'
              ? 'nav-item advisor active'
              : 'nav-item advisor'
          }
        >
          <span>✦</span>
          AI Financial Advisor
        </Link>
      </nav>

      <div className="sidebar-bottom">
        <div className="user-card">
          <div className="avatar" style={{ background: isAdmin ? '#b45309' : '#3730a3' }}>
            {userInitial}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <strong style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.name || 'User'}
              </strong>
              <span
                style={{
                  background: isAdmin ? '#fef3c7' : '#e0e7ff',
                  color: isAdmin ? '#92400e' : '#3730a3',
                  fontSize: '9px',
                  fontWeight: 'bold',
                  padding: '1px 5px',
                  borderRadius: '4px',
                  letterSpacing: '0.5px'
                }}
              >
                {roleName}
              </span>
            </div>
            <span style={{ fontSize: '10px', color: '#9ca3af', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user?.email || ''}
            </span>
          </div>
        </div>

        <button className="logout-btn" onClick={handleLogout} style={{ marginTop: '12px' }}>
          ↪ Logout
        </button>
      </div>
    </aside>
  )
}
