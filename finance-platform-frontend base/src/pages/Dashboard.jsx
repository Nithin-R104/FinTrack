import '../App.css'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import api from '../api/axios'

function App() {
  const navigate = useNavigate()
  const location = useLocation()
  const [showNotifications, setShowNotifications] = useState(false)
  const [showProfile, setShowProfile] = useState(false)
  const [accounts, setAccounts] = useState([])
  const [budgets, setBudgets] = useState([])
  const [goals, setGoals] = useState([])
  const [transactions, setTransactions] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)

  const user = JSON.parse(localStorage.getItem('user'))

  useEffect(() => {
    loadDashboardData()
  }, [])

  async function loadDashboardData() {
    if (!user) return

    try {
      setLoading(true)

      const [accountsRes, budgetsRes, goalsRes, transactionsRes, categoriesRes] = await Promise.all([
        api.get('/accounts'),
        api.get('/budgets'),
        api.get('/savings-goals'),
        api.get('/transactions'),
        api.get('/categories')
      ])

      const categoryMap = new Map((categoriesRes.data || []).map(category => [category.id, category.name]))

      const myAccounts = accountsRes.data.filter(acc => acc.user_id === user.id)
      const myBudgets = (budgetsRes.data || [])
        .filter(budget => budget.user_id === user.id)
        .map(budget => ({
          ...budget,
          categoryName: budget.categories?.name || (budget.category_id ? categoryMap.get(budget.category_id) : null)
        }))

      const myGoals = (goalsRes.data || []).filter(goal => goal.user_id === user.id)
      const myTransactions = (transactionsRes.data || [])
        .filter(transaction => transaction.user_id === user.id)
        .map(transaction => ({
          ...transaction,
          categoryName: transaction.categories?.name || (transaction.category_id ? categoryMap.get(transaction.category_id) : null)
        }))

      setAccounts(myAccounts)
      setBudgets(myBudgets)
      setGoals(myGoals)
      setTransactions(myTransactions)
      setCategories(categoriesRes.data || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  function handleLogout() {
    navigate('/login')
  }

  const totalBalance = accounts.reduce((sum, account) => sum + Number(account.balance || 0), 0)

  const thisMonth = new Date()
  const thisMonthTransactions = transactions.filter(transaction => {
    const date = new Date(transaction.transaction_date)
    return date.getMonth() === thisMonth.getMonth() && date.getFullYear() === thisMonth.getFullYear()
  })

  const monthlyIncome = thisMonthTransactions
    .filter(transaction => Number(transaction.amount) > 0)
    .reduce((sum, transaction) => sum + Number(transaction.amount), 0)

  const monthlySpending = thisMonthTransactions
    .filter(transaction => Number(transaction.amount) < 0)
    .reduce((sum, transaction) => sum + Math.abs(Number(transaction.amount)), 0)

  const totalBudget = budgets.reduce((sum, budget) => sum + Number(budget.amount_limit || 0), 0)

  const totalBudgetSpent = budgets.reduce((sum, budget) => {
    const categoryName = budget.categoryName || budget.categories?.name

    const spent = transactions
      .filter(transaction => Number(transaction.amount) < 0 && (transaction.categoryName || transaction.categories?.name) === categoryName)
      .reduce((innerSum, transaction) => innerSum + Math.abs(Number(transaction.amount)), 0)

    return sum + spent
  }, 0)

  const totalTarget = goals.reduce((sum, goal) => sum + Number(goal.target_amount || 0), 0)
  const totalSaved = goals.reduce((sum, goal) => sum + Number(goal.current_amount || 0), 0)

  const savingsRate = monthlyIncome > 0 ? ((monthlyIncome - monthlySpending) / monthlyIncome) * 100 : 0
  const budgetAdherence = totalBudget > 0 ? ((totalBudget - totalBudgetSpent) / totalBudget) * 100 : 0
  const healthScore = Math.min(100, Math.max(0, Math.round((savingsRate * 0.6) + (budgetAdherence * 0.4))))

  const spendingChartData = Array.from({ length: 6 }, (_, index) => {
    const date = new Date()
    date.setDate(1)
    date.setMonth(date.getMonth() - (5 - index))

    const monthLabel = date.toLocaleString('en-US', { month: 'short' })
    const monthTotal = transactions
      .filter(transaction => {
        const transactionDate = new Date(transaction.transaction_date)
        return (
          Number(transaction.amount) < 0 &&
          transactionDate.getMonth() === date.getMonth() &&
          transactionDate.getFullYear() === date.getFullYear()
        )
      })
      .reduce((sum, transaction) => sum + Math.abs(Number(transaction.amount)), 0)

    return {
      month: monthLabel,
      value: monthTotal
    }
  })

  const chartMax = Math.max(...spendingChartData.map(item => item.value), 1)

  const recentTransactions = [...transactions]
    .sort((a, b) => new Date(b.transaction_date) - new Date(a.transaction_date))
    .slice(0, 3)

  const budgetProgress = budgets.slice(0, 3).map(budget => {
    const categoryName = budget.categoryName || budget.categories?.name
    const spent = transactions
      .filter(transaction => Number(transaction.amount) < 0 && (transaction.categoryName || transaction.categories?.name) === categoryName)
      .reduce((sum, transaction) => sum + Math.abs(Number(transaction.amount)), 0)

    return {
      id: budget.id,
      name: categoryName || 'Budget',
      spent,
      limit: Number(budget.amount_limit || 0),
      percent: budget.amount_limit ? Math.min(100, Math.round((spent / Number(budget.amount_limit)) * 100)) : 0
    }
  })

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
              <strong>{user?.name || 'User'}</strong>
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
            <h1>Good evening, {user?.name?.split(' ')[0] || 'there'} 👋</h1>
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
                {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
              </button>

              {showProfile && (
                <div className="profile-popup">
                  <strong>{user?.name || 'User'}</strong>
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
            <h2>₹{loading ? '0' : totalBalance.toLocaleString('en-IN')}</h2>
            <p className="positive">↑ {Math.max(0, Math.round((totalSaved / Math.max(totalTarget, 1)) * 100))}% <span>goal progress</span></p>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Monthly Income</span>
              <div className="stat-icon income">↗</div>
            </div>
            <h2>₹{monthlyIncome.toLocaleString('en-IN')}</h2>
            <p className="positive">↑ {Math.max(0, Math.round(savingsRate))}% <span>this month</span></p>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Monthly Spending</span>
              <div className="stat-icon spending">↘</div>
            </div>
            <h2>₹{monthlySpending.toLocaleString('en-IN')}</h2>
            <p className="negative">↓ {Math.max(0, Math.round((monthlySpending / Math.max(monthlyIncome, 1)) * 100))}% <span>of income</span></p>
          </div>

          <div className="stat-card health">
            <div className="stat-top">
              <span>Financial Health</span>
              <div className="stat-icon health-icon">★</div>
            </div>
            <h2>{healthScore}<span>/100</span></h2>
            <p className="health-text">{healthScore >= 75 ? 'Excellent financial health' : healthScore >= 50 ? 'Healthy but can improve' : 'Needs attention'}</p>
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
                <span>₹{Math.round(chartMax / 1000)}k</span>
                <span>₹{Math.round((chartMax * 0.75) / 1000)}k</span>
                <span>₹{Math.round((chartMax * 0.5) / 1000)}k</span>
                <span>₹{Math.round((chartMax * 0.25) / 1000)}k</span>
                <span>₹0</span>
              </div>

              <div className="chart-area">
                <div className="grid-line"></div>
                <div className="grid-line"></div>
                <div className="grid-line"></div>
                <div className="grid-line"></div>

                <div className="bars">
                  {spendingChartData.map((item, index) => (
                    <div className="bar-group" key={`${item.month}-${index}`}>
                      <div
                        className={`bar ${index === spendingChartData.length - 1 ? 'current' : ''}`}
                        style={{ height: `${Math.max(8, (item.value / chartMax) * 100)}%` }}
                      ></div>
                      <span>{item.month}</span>
                    </div>
                  ))}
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
                <strong>{healthScore}</strong>
                <span>/100</span>
              </div>
            </div>

            <div className="health-status">
              <strong>{healthScore >= 75 ? 'Excellent' : healthScore >= 50 ? 'Good' : 'Needs work'}</strong>
              <p>{healthScore >= 75 ? "You're doing great! Keep maintaining your savings habits." : 'Try increasing your savings rate and staying closer to your budget.'}</p>
            </div>

            <div className="health-details">
              <div>
                <span>Savings Rate</span>
                <strong>{Math.round(savingsRate)}%</strong>
              </div>
              <div>
                <span>Budget Adherence</span>
                <strong>{Math.round(budgetAdherence)}%</strong>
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

            {recentTransactions.length > 0 ? recentTransactions.map(transaction => (
              <div className="transaction" key={transaction.id}>
                <div className={`transaction-icon ${Number(transaction.amount) > 0 ? 'salary' : 'food'}`}>
                  {Number(transaction.amount) > 0 ? '💰' : '🧾'}
                </div>
                <div className="transaction-info">
                  <strong>{transaction.merchant_name || 'Transaction'}</strong>
                  <span>{transaction.categories?.name || 'General'} • {new Date(transaction.transaction_date).toLocaleDateString()}</span>
                </div>
                <strong className={`amount ${Number(transaction.amount) > 0 ? 'income-amount' : 'expense'}`}>
                  {Number(transaction.amount) > 0 ? '+' : '-'}₹{Math.abs(Number(transaction.amount)).toLocaleString('en-IN')}
                </strong>
              </div>
            )) : (
              <div className="transaction">
                <div className="transaction-info">
                  <strong>No transactions yet</strong>
                  <span>Add your first expense or income to see updates.</span>
                </div>
              </div>
            )}
          </div>

          <div className="card budget-card">
            <div className="card-header">
              <div>
                <h3>Budget Progress</h3>
                <p>{new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' })}</p>
              </div>
              <Link to="/budgets" className="view-btn">
                Manage →
              </Link>
            </div>

            {budgetProgress.length > 0 ? budgetProgress.map(budget => (
              <div className="budget-item" key={budget.id}>
                <div className="budget-title">
                  <span>{budget.name}</span>
                  <strong>₹{budget.spent.toLocaleString('en-IN')} / ₹{budget.limit.toLocaleString('en-IN')}</strong>
                </div>
                <div className="progress">
                  <div style={{ width: `${budget.percent}%` }}></div>
                </div>
                <span className="remaining">₹{Math.max(budget.limit - budget.spent, 0).toLocaleString('en-IN')} remaining</span>
              </div>
            )) : (
              <div className="budget-item">
                <div className="budget-title">
                  <span>No budgets added yet</span>
                  <strong>₹0 / ₹0</strong>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  )
}

export default App