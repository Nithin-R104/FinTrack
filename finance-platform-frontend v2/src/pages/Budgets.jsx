import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest } from '../api'

function monthStart() {
  const date = new Date()
  date.setDate(1)
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 10)
}

function formatCurrency(value) {
  return `₹${Math.abs(Number(value || 0)).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
}

function Budgets() {
  const navigate = useNavigate()
  const [budgets, setBudgets] = useState([])
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [newBudget, setNewBudget] = useState({ category: 'Food & Dining', limit: '' })

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      navigate('/login', { replace: true })
      return
    }

    Promise.all([apiRequest('/budgets'), apiRequest('/transactions')])
      .then(([storedBudgets, storedTransactions]) => {
        setBudgets(storedBudgets || [])
        setTransactions(storedTransactions || [])
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [navigate])

  function getSpent(budget) {
    const now = new Date()
    return transactions
      .filter((t) => {
        const date = new Date(`${String(t.transaction_date).slice(0, 10)}T00:00:00`)
        const sameCategory = budget.category_id
          ? t.category_id === budget.category_id
          : t.categories?.name === budget.categories?.name
        return (
          sameCategory &&
          date.getFullYear() === now.getFullYear() &&
          date.getMonth() === now.getMonth() &&
          Number(t.amount) < 0
        )
      })
      .reduce((sum, t) => sum + Math.abs(Number(t.amount)), 0)
  }

  const totalBudget = budgets.reduce((sum, b) => sum + Number(b.amount_limit), 0)
  const totalSpent = budgets.reduce((sum, b) => sum + getSpent(b), 0)
  const remaining = Math.max(0, totalBudget - totalSpent)
  const overallPercentage = totalBudget ? Math.round((totalSpent / totalBudget) * 100) : 0

  async function addBudget(e) {
    e.preventDefault()
    setError('')

    if (!newBudget.limit || Number(newBudget.limit) <= 0) {
      setError('Enter a valid monthly limit.')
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
      setBudgets((current) => [...current, budget])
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
      setBudgets((current) => current.filter((b) => b.id !== id))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const now = new Date()
  const monthUpper = now.toLocaleDateString('en-IN', { month: 'long' }).toUpperCase()
  const monthShortUpper = now.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }).toUpperCase()
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()

  return (
    <div>
      <header className="ft-page-head">
        <div>
          <h1>Budgets</h1>
          <p>Set category limits and see what&apos;s left to spend.</p>
        </div>
        <div className="ft-head-right">
          <button type="button" className="ft-btn" onClick={() => setShowForm(!showForm)}>
            {showForm ? 'Close form' : '+ New budget'}
          </button>
        </div>
      </header>

      <section className="ft-split">
        <div className="ft-split-left">
          <span className="ft-micro-muted">MONTHLY BUDGET · {monthUpper}</span>
          <div className="ft-hero-amount" style={{ fontSize: '42px', margin: '10px 0 8px' }}>
            {formatCurrency(totalSpent)} / {formatCurrency(totalBudget)}
          </div>
          <div className="ft-kpi-sub">
            {formatCurrency(remaining)} left across {budgets.length} {budgets.length === 1 ? 'category' : 'categories'}
          </div>
        </div>

        <div className="ft-split-right">
          <span className="ft-micro-label">BUDGET USED</span>
          <div style={{ fontSize: '34px', fontWeight: 600, margin: '8px 0 12px', letterSpacing: '-0.02em' }}>
            {overallPercentage}%
          </div>
          <div className="ft-progress-track">
            <div
              className={`ft-progress-fill ${overallPercentage >= 100 ? 'over' : ''}`}
              style={{ width: `${Math.min(100, overallPercentage)}%` }}
            />
          </div>
          <div className="ft-progress-caption">
            01–{lastDay} {monthShortUpper}
          </div>
        </div>
      </section>

      {error && <p role="alert" className="ft-error" style={{ marginTop: '18px' }}>{error}</p>}

      {showForm && (
        <form className="ft-inline-form" onSubmit={addBudget} style={{ marginTop: '18px' }}>
          <h3>Create new budget</h3>
          <div className="ft-form-grid">
            <div className="ft-field">
              <label>Category</label>
              <select
                className="ft-select"
                value={newBudget.category}
                onChange={(e) => setNewBudget({ ...newBudget, category: e.target.value })}
              >
                <option>Food & Dining</option>
                <option>Housing</option>
                <option>Groceries</option>
                <option>Shopping</option>
                <option>Transport</option>
                <option>Entertainment</option>
                <option>Utilities</option>
                <option>Bills</option>
                <option>Healthcare</option>
                <option>Education</option>
              </select>
            </div>
            <div className="ft-field">
              <label>Monthly limit (₹)</label>
              <input
                type="number"
                className="ft-input"
                placeholder="10000"
                value={newBudget.limit}
                onChange={(e) => setNewBudget({ ...newBudget, limit: e.target.value })}
              />
            </div>
          </div>
          <div className="ft-form-actions">
            <button type="submit" className="ft-btn">Save budget</button>
            <button type="button" className="ft-btn-outline" onClick={() => setShowForm(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <hr className="ft-rule-strong" />

      <section>
        <div className="ft-section-head">
          <h2>Category budgets</h2>
        </div>

        <div className="ft-table-wrap">
          <table className="ft-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Spent</th>
                <th>Limit</th>
                <th style={{ width: '32%' }}>Usage</th>
                <th className="right">Remaining</th>
                <th className="right" style={{ width: '70px' }}></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="ft-td-muted">Loading budgets...</td>
                </tr>
              ) : budgets.length === 0 ? (
                <tr>
                  <td colSpan={6} className="ft-td-muted">
                    No budgets configured yet. Click &ldquo;+ New budget&rdquo; to set a monthly limit.
                  </td>
                </tr>
              ) : (
                budgets.map((budget) => {
                  const spent = getSpent(budget)
                  const limit = Number(budget.amount_limit)
                  const pct = limit ? Math.round((spent / limit) * 100) : 0
                  const left = Math.max(0, limit - spent)
                  return (
                    <tr key={budget.id}>
                      <td className="ft-td-primary">
                        {budget.categories?.name || 'Uncategorized'}
                      </td>
                      <td className="ft-td-muted">{formatCurrency(spent)}</td>
                      <td className="ft-td-muted">{formatCurrency(limit)}</td>
                      <td>
                        <div className="ft-progress-track">
                          <div
                            className={`ft-progress-fill ${pct >= 100 ? 'over' : ''}`}
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                        <div className="ft-progress-caption">{pct}% used</div>
                      </td>
                      <td className="right ft-td-primary">{formatCurrency(left)}</td>
                      <td className="right">
                        <button
                          type="button"
                          className="ft-link-danger"
                          onClick={() => deleteBudget(budget.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

export default Budgets
