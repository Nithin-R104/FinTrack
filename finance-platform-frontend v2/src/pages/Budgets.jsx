import '../App.css'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest } from '../api'

function monthStart() {
  const date = new Date()
  date.setDate(1)
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 10)
}

function currentMonthLabel() {
  return new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
}

function Budgets() {
  const navigate = useNavigate()
  const [budgets, setBudgets] = useState([])
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      navigate('/login', { replace: true })
      return
    }

    Promise.all([apiRequest('/budgets'), apiRequest('/transactions')])
      .then(([storedBudgets, storedTransactions]) => {
        setBudgets(storedBudgets)
        setTransactions(storedTransactions)
      })
      .catch(requestError => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [navigate])

  const [showForm, setShowForm] = useState(false)

  const [newBudget, setNewBudget] = useState({
    category: 'Food & Dining',
    limit: ''
  })

  function getSpent(budget) {
    const now = new Date()
    return transactions
      .filter(transaction => {
        const date = new Date(`${String(transaction.transaction_date).slice(0, 10)}T00:00:00`)
        const sameCategory = budget.category_id
          ? transaction.category_id === budget.category_id
          : transaction.categories?.name === budget.categories?.name
        return sameCategory && date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && Number(transaction.amount) < 0
      })
      .reduce((sum, transaction) => sum + Math.abs(Number(transaction.amount)), 0)
  }

  const totalBudget = budgets.reduce(
    (sum, budget) => sum + Number(budget.amount_limit),
    0
  )

  const totalSpent = budgets.reduce(
    (sum, budget) => sum + getSpent(budget),
    0
  )

  const remaining = totalBudget - totalSpent

  const overallPercentage = totalBudget ? Math.round((totalSpent / totalBudget) * 100) : 0

  async function addBudget(e) {
  e.preventDefault()
  setError('')

    if (!newBudget.limit) {
      setError('Enter a monthly limit.')
      return
    }

    try {
      const budget = await apiRequest('/budgets', {
        method: 'POST',
        body: JSON.stringify({
          category_name: newBudget.category,
          amount_limit: Number(newBudget.limit),
          period: 'monthly',
          start_date: monthStart(),
        }),
      })
      setBudgets(current => [...current, budget])
      setNewBudget({ category: 'Food & Dining', limit: '' })
      setShowForm(false)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function deleteBudget(id) {
    setError('')
    try {
      await apiRequest(`/budgets/${id}`, { method: 'DELETE' })
      setBudgets(current => current.filter(budget => budget.id !== id))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Budgets</h1>
          <p>Manage your spending limits for {currentMonthLabel()}.</p>
        </div>

        <button
          className="primary-btn"
          onClick={() => setShowForm(!showForm)}
        >
          + Add Budget
        </button>
      </div>

      <div className="budget-summary">
        <div className="summary-card">
          <span>Total Budget</span>
          <strong>
            ₹{totalBudget.toLocaleString('en-IN')}
          </strong>
        </div>

        <div className="summary-card">
          <span>Total Spent</span>
          <strong className="expense-text">
            ₹{totalSpent.toLocaleString('en-IN')}
          </strong>
        </div>

        <div className="summary-card">
          <span>Remaining</span>
          <strong className="income-text">
            ₹{remaining.toLocaleString('en-IN')}
          </strong>
        </div>

        <div className="summary-card">
          <span>Budget Used</span>
          <strong>{overallPercentage}%</strong>
        </div>
      </div>

      {error && <p role="alert">{error}</p>}

      {showForm && (
        <form className="budget-form" onSubmit={addBudget}>
          <h3>Create New Budget</h3>

          <div className="form-grid">
            <div>
              <label>Category</label>

              <select
                value={newBudget.category}
                onChange={e =>
                  setNewBudget({
                    ...newBudget,
                    category: e.target.value
                  })
                }
              >
                <option>Food & Dining</option>
                <option>Shopping</option>
                <option>Transport</option>
                <option>Entertainment</option>
                <option>Bills</option>
                <option>Healthcare</option>
                <option>Education</option>
              </select>
            </div>

            <div>
              <label>Monthly Limit</label>

              <input
                type="number"
                placeholder="Enter budget amount"
                value={newBudget.limit}
                onChange={e =>
                  setNewBudget({
                    ...newBudget,
                    limit: e.target.value
                  })
                }
              />
            </div>
          </div>

          <div className="form-actions">
  <button className="primary-btn" type="submit">
    Add Budget
  </button>

  <button
    type="button"
    className="cancel-btn"
    onClick={() => setShowForm(false)}
  >
    Cancel
  </button>
</div>
        </form>
      )}

      <div className="budget-overview-card">
        <div className="budget-overview-header">
          <div>
            <h3>Monthly Budget Overview</h3>
            <p>{currentMonthLabel()}</p>
          </div>

          <strong>{overallPercentage}% used</strong>
        </div>

        <div className="large-progress">
          <div
            style={{
              width: `${Math.min(overallPercentage, 100)}%`
            }}
          ></div>
        </div>

        <div className="budget-overview-details">
          <span>
            ₹{totalSpent.toLocaleString('en-IN')} spent
          </span>

          <span>
            ₹{remaining.toLocaleString('en-IN')} remaining
          </span>
        </div>
      </div>

      <div className="budget-grid">
        {budgets.map(budget => {
          const spent = getSpent(budget)
          const limit = Number(budget.amount_limit)
          const percentage = limit ? Math.round((spent / limit) * 100) : 0

          const isOverBudget = percentage >= 100
          const isWarning = percentage >= 80 && percentage < 100

          return (
            <div className="budget-box" key={budget.id}>
              <div className="budget-box-header">
                <div>
                  <h3>{budget.categories?.name || 'Uncategorized'}</h3>
                  <span>Monthly budget</span>
                </div>

                <button
                  className="delete-btn"
                  onClick={() => deleteBudget(budget.id)}
                >
                  Delete
                </button>
              </div>

              <div className="budget-amounts">
                <strong>₹{spent.toLocaleString('en-IN')}</strong>

                <span>
                  of ₹{limit.toLocaleString('en-IN')}
                </span>
              </div>

              <div className="progress budget-progress">
                <div
                  style={{
                    width: `${Math.min(percentage, 100)}%`
                  }}
                  className={
                    isOverBudget
                      ? 'progress-danger'
                      : isWarning
                      ? 'progress-warning'
                      : ''
                  }
                ></div>
              </div>

              <div className="budget-footer">
                <span
                  className={
                    isOverBudget
                      ? 'budget-danger'
                      : isWarning
                      ? 'budget-warning'
                      : 'budget-good'
                  }
                >
                  {isOverBudget
                    ? 'Over budget'
                    : isWarning
                    ? 'Almost reached'
                    : 'On track'}
                </span>

                <span>{percentage}% used</span>
              </div>
            </div>
          )
        })}
        {!loading && budgets.length === 0 && <p>No budgets recorded for this account.</p>}
        {loading && <p>Loading budgets...</p>}
      </div>
    </div>
  )
}

export default Budgets