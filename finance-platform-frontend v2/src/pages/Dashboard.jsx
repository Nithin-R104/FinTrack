import '../App.css'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { apiRequest } from '../api'

function readUser() {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null')
  } catch {
    return null
  }
}

function toLocalDate(value) {
  const [year, month, day] = String(value).slice(0, 10).split('-').map(Number)
  return new Date(year, month - 1, day)
}

function formatCurrency(value) {
  return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
}

function App() {
  const navigate = useNavigate()
  const location = useLocation()
  const [showNotifications, setShowNotifications] = useState(false)
  const [showProfile, setShowProfile] = useState(false)
  const [user] = useState(readUser)
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!localStorage.getItem('token') || !user) {
      navigate('/login', { replace: true })
      return
    }

    apiRequest('/transactions')
      .then(setTransactions)
      .catch(requestError => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [navigate, user])

  function handleLogout() {
    apiRequest('/logout', { method: 'POST' }).catch(() => {})
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    navigate('/login')
  }

  const now = new Date()
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const monthLabel = now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
  const monthlyTransactions = transactions.filter(transaction =>
    String(transaction.transaction_date).startsWith(monthKey)
  )
  const totalIncome = monthlyTransactions
    .filter(transaction => Number(transaction.amount) > 0)
    .reduce((sum, transaction) => sum + Number(transaction.amount), 0)
  const monthlySpending = monthlyTransactions
    .filter(transaction => Number(transaction.amount) < 0)
    .reduce((sum, transaction) => sum + Math.abs(Number(transaction.amount)), 0)
  const netFlow = totalIncome - monthlySpending
  const monthlyMonths = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    const spending = transactions
      .filter(transaction => String(transaction.transaction_date).startsWith(key) && Number(transaction.amount) < 0)
      .reduce((sum, transaction) => sum + Math.abs(Number(transaction.amount)), 0)
    return { key, label: date.toLocaleDateString('en-IN', { month: 'short' }), spending }
  })
  const chartMax = Math.max(1, ...monthlyMonths.map(month => month.spending))
  const topCategories = Object.entries(monthlyTransactions
    .filter(transaction => Number(transaction.amount) < 0)
    .reduce((categories, transaction) => {
      const name = transaction.categories?.name || 'Uncategorized'
      categories[name] = (categories[name] || 0) + Math.abs(Number(transaction.amount))
      return categories
    }, {}))
    .sort((left, right) => right[1] - left[1])
    .slice(0, 3)
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'there'

  return (
    <div className="app">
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
    <div className="avatar">{user?.name?.charAt(0).toUpperCase() || 'U'}</div>
    <div>
        <strong>{user?.name || 'Your account'}</strong>
        <span>{user?.email || ''}</span>
    </div>
  </div>

  <button className="logout-btn" onClick={handleLogout}>
    ↪ Logout
  </button>
</div>
</aside>

      <main className="main">
        <header className="topbar">
          <div>
            <h1>Good evening, {firstName}</h1>
            <p>Here's your financial overview</p>
          </div>

          <div className="top-actions">

  <div className="top-action-wrapper">
    <button
      className="notification"
      onClick={() => setShowNotifications(!showNotifications)}
    >
      🔔
    </button>

    {showNotifications && (
      <div className="notification-popup">
        <strong>Notifications</strong>
        <p>{monthlyTransactions.length} transactions recorded in {monthLabel}.</p>
      </div>
    )}
  </div>

  <div className="top-action-wrapper">
    <button
      className="profile"
      onClick={() => setShowProfile(!showProfile)}
    >
      {user?.name?.charAt(0).toUpperCase() || 'U'}
    </button>

    {showProfile && (
      <div className="profile-popup">
        <strong>{user?.name || 'Your account'}</strong>
        <span>{user?.email || ''}</span>

        <button onClick={handleLogout}>
          ↪ Logout
        </button>
      </div>
    )}
  </div>

</div>
        </header>

        <section className="stats">
          <div className="stat-card">
            <div className="stat-top">
              <span>Monthly Net Flow</span>
              <div className="stat-icon balance">₹</div>
            </div>
            <h2>{formatCurrency(netFlow)}</h2>
            <p>Income less spending in {monthLabel}</p>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Monthly Income</span>
              <div className="stat-icon income">↗</div>
            </div>
            <h2>{formatCurrency(totalIncome)}</h2>
            <p>{monthLabel}</p>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Monthly Spending</span>
              <div className="stat-icon spending">↘</div>
            </div>
            <h2>{formatCurrency(monthlySpending)}</h2>
            <p>{monthLabel}</p>
          </div>

          <div className="stat-card health">
            <div className="stat-top">
              <span>Transactions This Month</span>
              <div className="stat-icon health-icon">★</div>
            </div>
            <h2>{monthlyTransactions.length}</h2>
            <p className="health-text">{loading ? 'Loading activity...' : 'Recorded transactions'}</p>
          </div>
        </section>

        <section className="dashboard-grid">
          <div className="card spending-card">
            <div className="card-header">
              <div>
                <h3>Monthly Spending</h3>
                <p>Expenses recorded over the last six months</p>
              </div>
              <span>{formatCurrency(monthlySpending)} this month</span>
            </div>

            <div className="chart">
              <div className="y-labels">
                <span>{formatCurrency(chartMax)}</span>
                <span>{formatCurrency(chartMax * 0.75)}</span>
                <span>{formatCurrency(chartMax * 0.5)}</span>
                <span>{formatCurrency(chartMax * 0.25)}</span>
                <span>₹0</span>
              </div>

              <div className="chart-area">
                <div className="grid-line"></div>
                <div className="grid-line"></div>
                <div className="grid-line"></div>
                <div className="grid-line"></div>

                <div className="bars">
                  {monthlyMonths.map(month => (
                    <div className="bar-group" key={month.key}>
                      <div className={`bar${month.key === monthKey ? ' current' : ''}`} style={{ height: `${(month.spending / chartMax) * 100}%` }}></div>
                      <span>{month.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="card health-card">
            <div className="card-header">
              <div>
                <h3>Monthly Cash Flow</h3>
                <p>{monthLabel}</p>
              </div>
            </div>

            <div className="score">
              <div className="score-circle">
                <strong>{formatCurrency(netFlow)}</strong>
                <span>net</span>
              </div>
            </div>

            <div className="health-status">
              <strong>{netFlow >= 0 ? 'Positive' : 'Negative'} net flow</strong>
              <p>Calculated from income and expenses recorded for this month.</p>
            </div>

            <div className="health-details">
              <div>
                <span>Income</span>
                <strong>{formatCurrency(totalIncome)}</strong>
              </div>
              <div>
                <span>Expenses</span>
                <strong>{formatCurrency(monthlySpending)}</strong>
              </div>
            </div>
          </div>
        </section>

        <section className="bottom-grid">
          <div className="card transactions-card">
            <div className="card-header">
              <div>
                <h3>Recent Transactions</h3>
                <p>Your latest financial activity</p>
              </div>
              <Link to="/transactions" className="view-btn">
  View all →
</Link>
            </div>

            {transactions.slice(0, 3).map(transaction => {
              const amount = Number(transaction.amount)
              const date = toLocalDate(transaction.transaction_date)
              return (
                <div className="transaction" key={transaction.id}>
                  <div className="transaction-icon">{amount >= 0 ? '↗' : '↘'}</div>
                  <div className="transaction-info">
                    <strong>{transaction.merchant_name || transaction.description || 'Transaction'}</strong>
                    <span>{transaction.categories?.name || 'Uncategorized'} • {date.toLocaleDateString('en-IN')}</span>
                  </div>
                  <strong className={`amount ${amount >= 0 ? 'income-amount' : 'expense'}`}>
                    {amount >= 0 ? '+' : '-'}{formatCurrency(Math.abs(amount))}
                  </strong>
                </div>
              )
            })}
            {!loading && transactions.length === 0 && <p>No transactions recorded yet.</p>}
          </div>

          <div className="card budget-card">
            <div className="card-header">
              <div>
                <h3>Top Spending Categories</h3>
                <p>{monthLabel}</p>
              </div>
              <Link to="/transactions" className="view-btn">View transactions →</Link>
            </div>

            {topCategories.map(([name, amount]) => (
              <div className="budget-item" key={name}>
                <div className="budget-title">
                  <span>{name}</span>
                  <strong>{formatCurrency(amount)}</strong>
                </div>
                <div className="progress">
                  <div style={{ width: `${Math.min((amount / monthlySpending) * 100, 100)}%` }}></div>
                </div>
                <span className="remaining">{monthlySpending ? `${Math.round((amount / monthlySpending) * 100)}% of monthly spending` : 'No spending recorded'}</span>
              </div>
            ))}
            {!loading && topCategories.length === 0 && <p>No expenses recorded this month.</p>}
          </div>
        </section>
      </main>
      {error && <p role="alert">{error}</p>}
    </div>
  )
}

export default App