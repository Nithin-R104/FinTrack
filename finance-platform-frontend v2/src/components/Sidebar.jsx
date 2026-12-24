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
    <header className="ft-topbar">
      <div className="ft-topbar-inner">
        <Link to="/dashboard" className="ft-brand">
          <span className="ft-brand-mark" aria-hidden="true">₹</span>
          <span className="ft-brand-text">FinTrack</span>
        </Link>

        <nav className="ft-nav" aria-label="Primary navigation">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={
                location.pathname === item.to ? 'ft-nav-link active' : 'ft-nav-link'
              }
            >
              {item.label}
            </Link>
          ))}
          {isAdmin && (
            <Link
              to="/admin"
              className={
                location.pathname === '/admin' ? 'ft-nav-link active' : 'ft-nav-link'
              }
            >
              Admin Portal
            </Link>
          )}
        </nav>

        <div className="ft-topbar-right">
          <span className="ft-workspace-label" title={user?.email || ''}>
            {isAdmin ? 'Administrator' : user?.name || 'Personal workspace'}
          </span>
          <button type="button" className="ft-logout-link" onClick={handleLogout}>
            Log out ↗
          </button>
        </div>
      </div>
    </header>
  )
}
