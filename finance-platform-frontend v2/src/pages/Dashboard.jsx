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
  const [healthData, setHealthData] = useState(null)
  const [healthLoading, setHealthLoading] = useState(true)
  const [recalculating, setRecalculating] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!localStorage.getItem('token') || !user) {
      navigate('/login', { replace: true })
      return
    }

    Promise.all([
      apiRequest('/transactions').catch(err => {
        setError(err.message)
        return []
      }),
      apiRequest('/financial-health').catch(err => {
        console.warn('Could not load health score:', err.message)
        return null
      }),
    ])
      .then(([storedTransactions, storedHealth]) => {
        setTransactions(storedTransactions || [])
        setHealthData(storedHealth)
      })
      .finally(() => {
        setLoading(false)
        setHealthLoading(false)
      })
  }, [navigate, user])

  function handleLogout() {
    apiRequest('/logout', { method: 'POST' }).catch(() => {})
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    navigate('/login')
  }

  function handleRecalculateHealth() {
    setRecalculating(true)
    apiRequest('/financial-health/recalculate', { method: 'POST' })
      .then(updated => {
        setHealthData(updated)
      })
      .catch(err => {
        console.warn('Recalculate failed:', err)
      })
      .finally(() => {
        setRecalculating(false)
      })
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

  const scoreValue = healthData ? healthData.score : null
  const scoreBadgeClass = healthData?.isProvisional
    ? 'provisional'
    : scoreValue >= 80
    ? 'excellent'
    : scoreValue >= 65
    ? 'good'
    : scoreValue >= 50
    ? 'fair'
    : 'attention'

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
              <span>Health Score</span>
              <div className="stat-icon health-icon">★</div>
            </div>
            <h2>{healthLoading ? '...' : healthData ? `${healthData.score}/100` : '—'}</h2>
            <p className="health-text">{healthLoading ? 'Calculating...' : healthData?.statusLabel || 'Available'}</p>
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

          {/* Adapted Financial Health Score Section */}
          <div className="card health-card">
            <div className="health-card-header">
              <div>
                <h3>
                  <span style={{ color: '#635bff' }}>✦</span> Financial Health Score
                </h3>
                <p>{monthLabel} • AI-Powered by Phi-4-mini</p>
              </div>
              <div className="health-header-actions">
                <button
                  className="score-refresh-btn"
                  onClick={handleRecalculateHealth}
                  disabled={recalculating}
                  title="Recalculate health score with Phi-4-mini"
                >
                  {recalculating ? '⟳ Analyzing...' : '⟳ Recalculate'}
                </button>
              </div>
            </div>

            {healthLoading ? (
              <div style={{ padding: '35px 20px', textAlign: 'center', color: '#8a92a1' }}>
                <p>✦ Local Phi-4-mini is evaluating your financial health...</p>
              </div>
            ) : healthData ? (
              <>
                <div className="score-gauge-container">
                  <div className="gauge-svg-wrap">
                    <svg viewBox="0 0 120 120">
                      <circle cx="60" cy="60" r="48" className="gauge-bg" />
                      <circle
                        cx="60"
                        cy="60"
                        r="48"
                        className={`gauge-progress ${scoreBadgeClass}`}
                        strokeDasharray={301.6}
                        strokeDashoffset={301.6 - (Math.min(100, Math.max(0, healthData.score)) / 100) * 301.6}
                      />
                    </svg>
                    <div className="gauge-center-text">
                      <span className="gauge-number">{healthData.score}</span>
                      <span className="gauge-total">/100</span>
                    </div>
                  </div>

                  <div className="score-summary-meta">
                    <span className={`health-status-badge ${scoreBadgeClass}`}>
                      {healthData.statusLabel || (healthData.isProvisional ? 'Provisional' : 'Active')}
                    </span>

                    {healthData.scoreDelta !== null && healthData.scoreDelta !== undefined && (
                      <span
                        className={`score-delta-tag ${
                          healthData.scoreDelta > 0
                            ? 'positive'
                            : healthData.scoreDelta < 0
                            ? 'negative'
                            : ''
                        }`}
                      >
                        {healthData.scoreDelta > 0 ? `▲ +${healthData.scoreDelta} pts` : healthData.scoreDelta < 0 ? `▼ ${healthData.scoreDelta} pts` : '● Unchanged'} vs prior check
                      </span>
                    )}

                    <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '4px' }}>
                      Savings Rate:{' '}
                      <strong>
                        {healthData.metrics?.savingsRate !== null && healthData.metrics?.savingsRate !== undefined
                          ? `${healthData.metrics.savingsRate.toFixed(1)}%`
                          : '—'}
                      </strong>
                    </div>
                  </div>
                </div>

                {healthData.isProvisional && (
                  <div className="health-provisional-banner">
                    ⓘ Provisional: {healthData.provisionalReason || 'Limited transaction history recorded so far. Add transactions to enhance accuracy.'}
                  </div>
                )}

                {healthData.insights?.summary && (
                  <div className="ai-explanation-box">
                    <span className="ai-box-badge">✦ AI Interpretation</span>
                    <p className="ai-explanation-text">{healthData.insights.summary}</p>
                  </div>
                )}

                <div className="health-insights-section">
                  {healthData.insights?.positiveHabits?.length > 0 && (
                    <div className="insight-group positive">
                      <div className="insight-group-title positive">✓ Positive Financial Habits</div>
                      <ul className="insight-list">
                        {healthData.insights.positiveHabits.map((habit, idx) => (
                          <li key={idx}>{habit}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {healthData.insights?.areasForImprovement?.length > 0 && (
                    <div className="insight-group improvement">
                      <div className="insight-group-title improvement">! Areas for Improvement</div>
                      <ul className="insight-list">
                        {healthData.insights.areasForImprovement.map((area, idx) => (
                          <li key={idx}>{area}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {healthData.insights?.recommendations?.length > 0 && (
                    <div className="insight-group recommendation">
                      <div className="insight-group-title recommendation">→ Actionable Recommendations</div>
                      <ul className="insight-list">
                        {healthData.insights.recommendations.map((rec, idx) => (
                          <li key={idx}>{rec}</li>
                        ))}
                      </ul>
                    </div>
                  )}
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
                  <div>
                    <span>Net Flow</span>
                    <strong style={{ color: netFlow >= 0 ? '#10b981' : '#ef4444' }}>
                      {formatCurrency(netFlow)}
                    </strong>
                  </div>
                </div>
              </>
            ) : (
              <div style={{ padding: '25px', textAlign: 'center', color: '#8a92a1' }}>
                <p>Unable to load financial health score at this time.</p>
              </div>
            )}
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
