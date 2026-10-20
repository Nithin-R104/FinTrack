import '../App.css'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest } from '../api'

function toGoalView(goal) {
  return {
    ...goal,
    name: goal.goal_name,
    target: Number(goal.target_amount),
    current: Number(goal.current_amount || 0),
    date: goal.target_date ? String(goal.target_date).slice(0, 10) : '',
  }
}

function formatDate(value) {
  if (!value) return 'No target date'
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-IN')
}

function SavingsGoals() {
  const navigate = useNavigate()
  const [goals, setGoals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      navigate('/login', { replace: true })
      return
    }

    apiRequest('/savings-goals')
      .then(storedGoals => setGoals(storedGoals.map(toGoalView)))
      .catch(requestError => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [navigate])

  const [showForm, setShowForm] = useState(false)

  const [newGoal, setNewGoal] = useState({
    name: '',
    target: '',
    current: '',
    date: ''
  })

  const totalTarget = goals.reduce(
    (sum, goal) => sum + goal.target,
    0
  )

  const totalSaved = goals.reduce(
    (sum, goal) => sum + goal.current,
    0
  )

  const totalRemaining = totalTarget - totalSaved

  async function addGoal(e) {
  e.preventDefault()
  setError('')

  if (!newGoal.name || !newGoal.target) {
    setError('Enter a goal name and target amount.')
    return
  }

  if (Number(newGoal.target) <= 0 || Number(newGoal.current || 0) < 0) {
    setError('Enter a positive target and a non-negative saved amount.')
    return
  }

    try {
      const goal = await apiRequest('/savings-goals', {
        method: 'POST',
        body: JSON.stringify({
          goal_name: newGoal.name,
          target_amount: Number(newGoal.target),
          current_amount: Number(newGoal.current) || 0,
          target_date: newGoal.date || null,
        }),
      })
      setGoals(current => [...current, toGoalView(goal)])
      setNewGoal({ name: '', target: '', current: '', date: '' })
      setShowForm(false)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function deleteGoal(id) {
    setError('')
    try {
      await apiRequest(`/savings-goals/${id}`, { method: 'DELETE' })
      setGoals(current => current.filter(goal => goal.id !== id))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Savings Goals</h1>
          <p>Track your progress towards your financial goals.</p>
        </div>

        <button
          className="primary-btn"
          onClick={() => setShowForm(!showForm)}
        >
          + Add Goal
        </button>
      </div>

      <div className="goal-summary">
        <div className="summary-card">
          <span>Total Goals</span>
          <strong>{goals.length}</strong>
        </div>

        <div className="summary-card">
          <span>Total Target</span>
          <strong>
            ₹{totalTarget.toLocaleString('en-IN')}
          </strong>
        </div>

        <div className="summary-card">
          <span>Total Saved</span>
          <strong className="income-text">
            ₹{totalSaved.toLocaleString('en-IN')}
          </strong>
        </div>

        <div className="summary-card">
          <span>Remaining</span>
          <strong>
            ₹{totalRemaining.toLocaleString('en-IN')}
          </strong>
        </div>
      </div>

      {error && <p role="alert">{error}</p>}

      {showForm && (
        <form className="goal-form" onSubmit={addGoal}>
          <h3>Create New Savings Goal</h3>

          <div className="form-grid">
            <div>
              <label>Goal Name</label>
              <input
                type="text"
                placeholder="e.g. New Phone"
                value={newGoal.name}
                onChange={e =>
                  setNewGoal({
                    ...newGoal,
                    name: e.target.value
                  })
                }
              />
            </div>

            <div>
              <label>Target Amount</label>
              <input
                type="number"
                placeholder="Enter target amount"
                value={newGoal.target}
                onChange={e =>
                  setNewGoal({
                    ...newGoal,
                    target: e.target.value
                  })
                }
              />
            </div>

            <div>
              <label>Current Savings</label>
              <input
                type="number"
                placeholder="Already saved"
                value={newGoal.current}
                onChange={e =>
                  setNewGoal({
                    ...newGoal,
                    current: e.target.value
                  })
                }
              />
            </div>

            <div>
              <label>Target Date</label>
              <input
                type="date"
                value={newGoal.date}
                onChange={e =>
                  setNewGoal({
                    ...newGoal,
                    date: e.target.value
                  })
                }
              />
            </div>
          </div>

          <div className="form-actions">
  <button className="primary-btn" type="submit">
    Add Goal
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

      <div className="goals-grid">
        {goals.map(goal => {
          const percentage = Math.min(
            Math.round((goal.current / goal.target) * 100),
            100
          )

          const remaining = Math.max(
            goal.target - goal.current,
            0
          )

          return (
            <div className="goal-card" key={goal.id}>
              <div className="goal-card-header">
                <div className="goal-icon">
                  ◎
                </div>

                <button
                  className="delete-btn"
                  onClick={() => deleteGoal(goal.id)}
                >
                  Delete
                </button>
              </div>

              <h3>{goal.name}</h3>

              <p className="goal-date">
                Target date: {formatDate(goal.date)}
              </p>

              <div className="goal-amount">
                <strong>
                  ₹{goal.current.toLocaleString('en-IN')}
                </strong>

                <span>
                  of ₹{goal.target.toLocaleString('en-IN')}
                </span>
              </div>

              <div className="progress goal-progress">
                <div
                  style={{
                    width: `${percentage}%`
                  }}
                ></div>
              </div>

              <div className="goal-footer">
                <strong>{percentage}% complete</strong>

                <span>
                  ₹{remaining.toLocaleString('en-IN')} left
                </span>
              </div>
            </div>
          )
        })}
        {!loading && goals.length === 0 && <p>No savings goals recorded for this account.</p>}
        {loading && <p>Loading savings goals...</p>}
      </div>
    </div>
  )
}

export default SavingsGoals