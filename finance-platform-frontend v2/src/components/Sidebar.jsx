import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const NAV_LINKS = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/transactions', label: 'Transactions' },
  { to: '/budgets', label: 'Budgets' },
  { to: '/savings-goals', label: 'Savings Goals' },
  { to: '/upload', label: 'Upload' },
  { to: '/reports', label: 'Reports' },
  { to: '/advisor', label: 'AI Financial Advisor' },
]

export function Sidebar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout, isAdmin } = useAuth()

  async function handleLogout() {
    await logout()
    navigate('/login')
  }

  return (
    <header className="editorial-topnav">
      <div className="editorial-topnav-inner">
        <Link to="/dashboard" className="editorial-brand">
          <span className="editorial-brand-mark" aria-hidden="true">₹</span>
          <span className="editorial-brand-name">FinTrack</span>
        </Link>

        <nav className="editorial-nav-links" aria-label="Primary">
          {NAV_LINKS.map((item) => {
            const active = location.pathname === item.to
            return (
              <Link
                key={item.to}
                to={item.to}
                className={active ? 'editorial-nav-link active' : 'editorial-nav-link'}
              >
                {item.label}
              </Link>
            )
          })}

          {isAdmin && (
            <Link
              to="/admin"
              className={
                location.pathname === '/admin'
                  ? 'editorial-nav-link active'
                  : 'editorial-nav-link'
              }
            >
              Admin Portal
            </Link>
          )}
        </nav>

        <div className="editorial-user-actions">
          <span className="editorial-user-name" title={user?.email || ''}>
            {user?.name || 'User'}
            {isAdmin ? ' · Admin' : ''}
          </span>
          <button
            type="button"
            className="editorial-signout-btn"
            onClick={handleLogout}
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  )
}
