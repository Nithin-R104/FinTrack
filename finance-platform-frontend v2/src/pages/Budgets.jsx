import '../App.css'
import { useState } from 'react'

function Budgets() {
  const [budgets, setBudgets] = useState([
    {
      id: 1,
      category: 'Food & Dining',
      limit: 10000,
      spent: 6450
    },
    {
      id: 2,
      category: 'Shopping',
      limit: 10000,
      spent: 7200
    },
    {
      id: 3,
      category: 'Transport',
      limit: 5000,
      spent: 2100
    },
    {
      id: 4,
      category: 'Entertainment',
      limit: 5000,
      spent: 1800
    },
    {
      id: 5,
      category: 'Bills',
      limit: 8000,
      spent: 6200
    }
  ])

  const [showForm, setShowForm] = useState(false)

  const [newBudget, setNewBudget] = useState({
    category: 'Food & Dining',
    limit: ''
  })

  const totalBudget = budgets.reduce(
    (sum, budget) => sum + budget.limit,
    0
  )

  const totalSpent = budgets.reduce(
    (sum, budget) => sum + budget.spent,
    0
  )

  const remaining = totalBudget - totalSpent

  const overallPercentage = Math.round(
    (totalSpent / totalBudget) * 100
  )

  function addBudget(e) {
  e.preventDefault()

  if (!newBudget.category || !newBudget.amount) {
    alert('Please fill all fields')
    return
  }

  if (Number(newBudget.amount) <= 0) {
    alert('Budget amount must be greater than 0')
    return
  }

    if (!newBudget.limit) {
      return
    }

    const budget = {
      id: Date.now(),
      category: newBudget.category,
      limit: Number(newBudget.limit),
      spent: 0
    }

    setBudgets([...budgets, budget])

    setNewBudget({
      category: 'Food & Dining',
      limit: ''
    })

    setShowForm(false)
  }

  function deleteBudget(id) {
    setBudgets(
      budgets.filter(budget => budget.id !== id)
    )
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Budgets</h1>
          <p>Manage your spending limits for September 2026.</p>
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
            <p>September 2026</p>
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
          const percentage = Math.round(
            (budget.spent / budget.limit) * 100
          )

          const isOverBudget = percentage >= 100
          const isWarning = percentage >= 80 && percentage < 100

          return (
            <div className="budget-box" key={budget.id}>
              <div className="budget-box-header">
                <div>
                  <h3>{budget.category}</h3>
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
                <strong>
                  ₹{budget.spent.toLocaleString('en-IN')}
                </strong>

                <span>
                  of ₹{budget.limit.toLocaleString('en-IN')}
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
      </div>
    </div>
  )
}

export default Budgets