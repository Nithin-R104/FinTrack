import '../App.css'
import { useState, useEffect } from 'react'
import api from '../api/axios'

function Budgets() {
  const [budgets, setBudgets] = useState([])
  const [transactions, setTransactions] = useState([])
  const [accountId, setAccountId] = useState(null)
  const [loading, setLoading] = useState(true)

  const [showForm, setShowForm] = useState(false)
  const [newBudget, setNewBudget] = useState({
    category: 'Food & Dining',
    limit: ''
  })

  const user = JSON.parse(localStorage.getItem('user'))

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)

      const accountsRes = await api.get('/accounts')
      const myAccount = accountsRes.data.find(acc => acc.user_id === user.id)
      if (!myAccount) {
        alert('No account found for this user.')
        setLoading(false)
        return
      }
      setAccountId(myAccount.id)

      const transactionsRes = await api.get('/transactions')
      const myTransactions = transactionsRes.data.filter(t => t.account_id === myAccount.id)
      setTransactions(myTransactions)

      const budgetsRes = await api.get('/budgets')
      const myBudgets = budgetsRes.data.filter(b => b.user_id === user.id)
      setBudgets(myBudgets)
    } catch (err) {
      console.error(err)
      alert('Failed to load budgets')
    } finally {
      setLoading(false)
    }
  }

  // work out how much has actually been spent in each budget's category
  function getSpent(budget) {
    return transactions
      .filter(t => Number(t.amount) < 0 && t.categories?.name === budget.categories?.name)
      .reduce((sum, t) => sum + Math.abs(Number(t.amount)), 0)
  }

  const totalBudget = budgets.reduce((sum, b) => sum + Number(b.amount_limit), 0)
  const totalSpent = budgets.reduce((sum, b) => sum + getSpent(b), 0)
  const remaining = totalBudget - totalSpent
  const overallPercentage = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0

  async function addBudget(e) {
    e.preventDefault()

    if (!newBudget.category || !newBudget.limit) {
      alert('Please fill all fields')
      return
    }

    if (Number(newBudget.limit) <= 0) {
      alert('Budget amount must be greater than 0')
      return
    }

    try {
      await api.post('/budgets', {
        user_id: user.id,
        category_name: newBudget.category,
        amount_limit: Number(newBudget.limit),
        period: 'monthly',
        start_date: new Date().toISOString(),
      })

      setNewBudget({ category: 'Food & Dining', limit: '' })
      setShowForm(false)
      loadData()
    } catch (err) {
      console.error(err)
      alert('Failed to add budget')
    }
  }

  async function deleteBudget(id) {
    try {
      await api.delete(`/budgets/${id}`)
      setBudgets(budgets.filter(b => b.id !== id))
    } catch (err) {
      console.error(err)
      alert('Failed to delete budget')
    }
  }

  if (loading) {
    return <div className="page"><p>Loading budgets...</p></div>
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Budgets</h1>
          <p>Manage your spending limits.</p>
        </div>

        <button className="primary-btn" onClick={() => setShowForm(!showForm)}>
          + Add Budget
        </button>
      </div>

      <div className="budget-summary">
        <div className="summary-card">
          <span>Total Budget</span>
          <strong>₹{totalBudget.toLocaleString('en-IN')}</strong>
        </div>

        <div className="summary-card">
          <span>Total Spent</span>
          <strong className="expense-text">₹{totalSpent.toLocaleString('en-IN')}</strong>
        </div>

        <div className="summary-card">
          <span>Remaining</span>
          <strong className="income-text">₹{remaining.toLocaleString('en-IN')}</strong>
        </div>

        <div className="summary-card">
          <span>Budget Used</span>
          <strong>{overallPercentage}%</strong>
        </div>
      </div>

      {showForm && (
        <form className="budget-form" onSubmit={addBudget}>
          <h3>Create New Budget</h3>

          <div className="form-grid">
            <div>
              <label>Category</label>
              <select
                value={newBudget.category}
                onChange={e => setNewBudget({ ...newBudget, category: e.target.value })}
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
                onChange={e => setNewBudget({ ...newBudget, limit: e.target.value })}
              />
            </div>
          </div>

          <div className="form-actions">
            <button className="primary-btn" type="submit">Add Budget</button>
            <button type="button" className="cancel-btn" onClick={() => setShowForm(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="budget-overview-card">
        <div className="budget-overview-header">
          <div>
            <h3>Monthly Budget Overview</h3>
          </div>
          <strong>{overallPercentage}% used</strong>
        </div>

        <div className="large-progress">
          <div style={{ width: `${Math.min(overallPercentage, 100)}%` }}></div>
        </div>

        <div className="budget-overview-details">
          <span>₹{totalSpent.toLocaleString('en-IN')} spent</span>
          <span>₹{remaining.toLocaleString('en-IN')} remaining</span>
        </div>
      </div>

      <div className="budget-grid">
        {budgets.map(budget => {
          const spent = getSpent(budget)
          const limit = Number(budget.amount_limit)
          const percentage = limit > 0 ? Math.round((spent / limit) * 100) : 0
          const isOverBudget = percentage >= 100
          const isWarning = percentage >= 80 && percentage < 100

          return (
            <div className="budget-box" key={budget.id}>
              <div className="budget-box-header">
                <div>
                  <h3>{budget.categories?.name}</h3>
                  <span>Monthly budget</span>
                </div>

                <button className="delete-btn" onClick={() => deleteBudget(budget.id)}>
                  Delete
                </button>
              </div>

              <div className="budget-amounts">
                <strong>₹{spent.toLocaleString('en-IN')}</strong>
                <span>of ₹{limit.toLocaleString('en-IN')}</span>
              </div>

              <div className="progress budget-progress">
                <div
                  style={{ width: `${Math.min(percentage, 100)}%` }}
                  className={isOverBudget ? 'progress-danger' : isWarning ? 'progress-warning' : ''}
                ></div>
              </div>

              <div className="budget-footer">
                <span className={isOverBudget ? 'budget-danger' : isWarning ? 'budget-warning' : 'budget-good'}>
                  {isOverBudget ? 'Over budget' : isWarning ? 'Almost reached' : 'On track'}
                </span>
                <span>{percentage}% used</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default Budgets