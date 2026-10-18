import '../App.css'
import { useState, useEffect } from 'react'
import api from '../api/axios'

function SavingsGoals() {
  const [goals, setGoals] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)

  const [newGoal, setNewGoal] = useState({
    name: '',
    target: '',
    current: '',
    date: ''
  })

  const user = JSON.parse(localStorage.getItem('user'))

  useEffect(() => {
    loadGoals()
  }, [])

  async function loadGoals() {
    if (!user) return

    try {
      setLoading(true)
      const response = await api.get('/savings-goals')
      const myGoals = response.data.filter(goal => goal.user_id === user.id)
      setGoals(myGoals)
    } catch (err) {
      console.error(err)
      alert('Failed to load savings goals')
    } finally {
      setLoading(false)
    }
  }

  const totalTarget = goals.reduce((sum, goal) => sum + Number(goal.target_amount || 0), 0)
  const totalSaved = goals.reduce((sum, goal) => sum + Number(goal.current_amount || 0), 0)
  const totalRemaining = totalTarget - totalSaved

  async function addGoal(e) {
    e.preventDefault()

    if (!newGoal.name || !newGoal.target) {
      alert('Please fill all fields')
      return
    }

    if (Number(newGoal.target) <= 0) {
      alert('Target amount must be greater than 0')
      return
    }

    try {
      const response = await api.post('/savings-goals', {
        user_id: user.id,
        goal_name: newGoal.name,
        target_amount: Number(newGoal.target),
        current_amount: Number(newGoal.current) || 0,
        target_date: newGoal.date || null,
      })

      setGoals(current => [...current, response.data])

      setNewGoal({
        name: '',
        target: '',
        current: '',
        date: ''
      })

      setShowForm(false)
    } catch (err) {
      console.error(err)
      alert('Failed to add goal')
    }
  }

  async function deleteGoal(id) {
    try {
      await api.delete(`/savings-goals/${id}`)
      setGoals(current => current.filter(goal => goal.id !== id))
    } catch (err) {
      console.error(err)
      alert('Failed to delete goal')
    }
  }

  if (loading) {
    return <div className="page"><p>Loading savings goals...</p></div>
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
          const target = Number(goal.target_amount || 0)
          const current = Number(goal.current_amount || 0)
          const percentage = target > 0 ? Math.min(Math.round((current / target) * 100), 100) : 0
          const remaining = Math.max(target - current, 0)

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

              <h3>{goal.goal_name}</h3>

              <p className="goal-date">
                Target date: {goal.target_date ? new Date(goal.target_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Not specified'}
              </p>

              <div className="goal-amount">
                <strong>
                  ₹{current.toLocaleString('en-IN')}
                </strong>

                <span>
                  of ₹{target.toLocaleString('en-IN')}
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
      </div>
    </div>
  )
}

export default SavingsGoals