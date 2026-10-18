import '../App.css'
import { useState } from 'react'

function SavingsGoals() {
  const [goals, setGoals] = useState([
    {
      id: 1,
      name: 'New Laptop',
      target: 80000,
      current: 35000,
      date: '30 Dec 2026'
    },
    {
      id: 2,
      name: 'Vacation',
      target: 50000,
      current: 18000,
      date: '15 Mar 2027'
    },
    {
      id: 3,
      name: 'Emergency Fund',
      target: 100000,
      current: 65000,
      date: '30 Jun 2027'
    }
  ])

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

   function addGoal(e) {
  e.preventDefault()

  if (!newGoal.goalName || !newGoal.targetAmount) {
    alert('Please fill all fields')
    return
  }

  if (Number(newGoal.targetAmount) <= 0) {
    alert('Target amount must be greater than 0')
    return
  }

    if (!newGoal.name || !newGoal.target) {
      return
    }

    const goal = {
      id: Date.now(),
      name: newGoal.name,
      target: Number(newGoal.target),
      current: Number(newGoal.current) || 0,
      date: newGoal.date || 'Not specified'
    }

    setGoals([...goals, goal])

    setNewGoal({
      name: '',
      target: '',
      current: '',
      date: ''
    })

    setShowForm(false)
  }

  function deleteGoal(id) {
    setGoals(
      goals.filter(goal => goal.id !== id)
    )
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
                Target date: {goal.date}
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
      </div>
    </div>
  )
}

export default SavingsGoals