import '../App.css'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useState } from 'react'

function App() {
  const navigate = useNavigate()
  const location = useLocation()
  const [showNotifications, setShowNotifications] = useState(false)
  const [showProfile, setShowProfile] = useState(false)

  function handleLogout() {
    navigate('/login')
  }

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
    <div className="avatar">AM</div>
    <div>
      <strong>Ajitesh Mohan</strong>
      <span>Personal Account</span>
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
            <h1>Good evening, Ajitesh 👋</h1>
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
        <p>You're within your monthly budget.</p>
        <p>Your savings goal is progressing well.</p>
      </div>
    )}
  </div>

  <div className="top-action-wrapper">
    <button
      className="profile"
      onClick={() => setShowProfile(!showProfile)}
    >
      AM
    </button>

    {showProfile && (
      <div className="profile-popup">
        <strong>Ajitesh Mohan</strong>
        <span>Personal Account</span>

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
              <span>Total Balance</span>
              <div className="stat-icon balance">₹</div>
            </div>
            <h2>₹84,250</h2>
            <p className="positive">↑ 8.4% <span>vs last month</span></p>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Monthly Income</span>
              <div className="stat-icon income">↗</div>
            </div>
            <h2>₹65,000</h2>
            <p className="positive">↑ 5.2% <span>vs last month</span></p>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Monthly Spending</span>
              <div className="stat-icon spending">↘</div>
            </div>
            <h2>₹28,450</h2>
            <p className="negative">↓ 3.1% <span>vs last month</span></p>
          </div>

          <div className="stat-card health">
            <div className="stat-top">
              <span>Financial Health</span>
              <div className="stat-icon health-icon">★</div>
            </div>
            <h2>82<span>/100</span></h2>
            <p className="health-text">Excellent financial health</p>
          </div>
        </section>

        <section className="dashboard-grid">
          <div className="card spending-card">
            <div className="card-header">
              <div>
                <h3>Spending Overview</h3>
                <p>Your spending during this month</p>
              </div>
              <select>
                <option>Last 6 months</option>
                <option>This year</option>
              </select>
            </div>

            <div className="chart">
              <div className="y-labels">
                <span>₹40k</span>
                <span>₹30k</span>
                <span>₹20k</span>
                <span>₹10k</span>
                <span>₹0</span>
              </div>

              <div className="chart-area">
                <div className="grid-line"></div>
                <div className="grid-line"></div>
                <div className="grid-line"></div>
                <div className="grid-line"></div>

                <div className="bars">
                  <div className="bar-group"><div className="bar" style={{height: '45%'}}></div><span>Apr</span></div>
                  <div className="bar-group"><div className="bar" style={{height: '62%'}}></div><span>May</span></div>
                  <div className="bar-group"><div className="bar" style={{height: '52%'}}></div><span>Jun</span></div>
                  <div className="bar-group"><div className="bar" style={{height: '75%'}}></div><span>Jul</span></div>
                  <div className="bar-group"><div className="bar" style={{height: '58%'}}></div><span>Aug</span></div>
                  <div className="bar-group"><div className="bar current" style={{height: '48%'}}></div><span>Sep</span></div>
                </div>
              </div>
            </div>
          </div>

          <div className="card health-card">
            <div className="card-header">
              <div>
                <h3>Financial Health</h3>
                <p>Based on your recent activity</p>
              </div>
            </div>

            <div className="score">
              <div className="score-circle">
                <strong>82</strong>
                <span>/100</span>
              </div>
            </div>

            <div className="health-status">
              <strong>Excellent</strong>
              <p>You're doing great! Keep maintaining your savings habits.</p>
            </div>

            <div className="health-details">
              <div>
                <span>Savings Rate</span>
                <strong>43%</strong>
              </div>
              <div>
                <span>Budget Adherence</span>
                <strong>91%</strong>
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

            <div className="transaction">
              <div className="transaction-icon food">🍔</div>
              <div className="transaction-info">
                <strong>Swiggy</strong>
                <span>Food & Dining • Today</span>
              </div>
              <strong className="amount expense">-₹450</strong>
            </div>

            <div className="transaction">
              <div className="transaction-icon shopping">🛍️</div>
              <div className="transaction-info">
                <strong>Amazon</strong>
                <span>Shopping • Yesterday</span>
              </div>
              <strong className="amount expense">-₹2,499</strong>
            </div>

            <div className="transaction">
              <div className="transaction-icon salary">💰</div>
              <div className="transaction-info">
                <strong>Salary</strong>
                <span>Income • Sep 1</span>
              </div>
              <strong className="amount income-amount">+₹65,000</strong>
            </div>
          </div>

          <div className="card budget-card">
            <div className="card-header">
              <div>
                <h3>Budget Progress</h3>
                <p>September 2026</p>
              </div>
              <Link to="/budgets" className="view-btn">
  Manage →
</Link>
            </div>

            <div className="budget-item">
              <div className="budget-title">
                <span>Food & Dining</span>
                <strong>₹6,450 / ₹10,000</strong>
              </div>
              <div className="progress">
                <div style={{width: '64%'}}></div>
              </div>
              <span className="remaining">₹3,550 remaining</span>
            </div>

            <div className="budget-item">
              <div className="budget-title">
                <span>Shopping</span>
                <strong>₹7,200 / ₹10,000</strong>
              </div>
              <div className="progress">
                <div style={{width: '72%'}}></div>
              </div>
              <span className="remaining">₹2,800 remaining</span>
            </div>

            <div className="budget-item">
              <div className="budget-title">
                <span>Transport</span>
                <strong>₹2,100 / ₹5,000</strong>
              </div>
              <div className="progress">
                <div style={{width: '42%'}}></div>
              </div>
              <span className="remaining">₹2,900 remaining</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

export default App