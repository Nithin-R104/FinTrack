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

function formatDateShort(value) {
  if (!value) return 'No target date'
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
    month: 'short',
    year: 'numeric',
  })
}

function formatCurrency(value) {
  return `₹${Math.abs(Number(value || 0)).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
}

function SavingsGoals() {
  const navigate = useNavigate()
  const [goals, setGoals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)

  const [newGoal, setNewGoal] = useState({
    name: '',
    target: '',
    current: '',
    date: '',
  })

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      navigate('/login', { replace: true })
      return
    }

    apiRequest('/savings-goals')
      .then((storedGoals) => setGoals((storedGoals || []).map(toGoalView)))
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [navigate])

  const totalTarget = goals.reduce((sum, g) => sum + g.target, 0)
  const totalSaved = goals.reduce((sum, g) => sum + g.current, 0)
  const totalRemaining = Math.max(0, totalTarget - totalSaved)
  const remainingPct = totalTarget ? Math.round((totalRemaining / totalTarget) * 100) : 0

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
      setGoals((current) => [...current, toGoalView(goal)])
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
      setGoals((current) => current.filter((g) => g.id !== id))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <div>
      <header className="ft-page-head">
        <div>
          <h1>Savings Goals</h1>
          <p>Track the milestones you&apos;re saving towards.</p>
        </div>
        <div className="ft-head-right">
          <button type="button" className="ft-btn" onClick={() => setShowForm(!showForm)}>
            {showForm ? 'Close form' : '+ New goal'}
          </button>
        </div>
      </header>

      <section className="ft-kpi-strip cols-3">
        <div className="ft-kpi-cell">
          <span className="ft-micro-label">TOTAL SAVED</span>
          <div className="ft-kpi-value green">{formatCurrency(totalSaved)}</div>
          <div className="ft-kpi-sub">
            Contributed across {goals.length} {goals.length === 1 ? 'goal' : 'goals'}
          </div>
        </div>
        <div className="ft-kpi-cell">
          <span className="ft-micro-muted">COMBINED TARGET</span>
          <div className="ft-kpi-value">{formatCurrency(totalTarget)}</div>
          <div className="ft-kpi-sub">Across active goals</div>
        </div>
        <div className="ft-kpi-cell">
          <span className="ft-micro-muted">STILL TO SAVE</span>
          <div className="ft-kpi-value">{formatCurrency(totalRemaining)}</div>
          <div className="ft-kpi-sub">About {remainingPct}% of combined target</div>
        </div>
      </section>

      {error && <p role="alert" className="ft-error">{error}</p>}

      {showForm && (
        <form className="ft-inline-form" onSubmit={addGoal}>
          <h3>Create new savings goal</h3>
          <div className="ft-form-grid">
            <div className="ft-field">
              <label>Goal name</label>
              <input
                type="text"
                className="ft-input"
                placeholder="e.g. Emergency fund"
                value={newGoal.name}
                onChange={(e) => setNewGoal({ ...newGoal, name: e.target.value })}
              />
            </div>
            <div className="ft-field">
              <label>Target amount (₹)</label>
              <input
                type="number"
                className="ft-input"
                placeholder="100000"
                value={newGoal.target}
                onChange={(e) => setNewGoal({ ...newGoal, target: e.target.value })}
              />
            </div>
            <div className="ft-field">
              <label>Current savings (₹)</label>
              <input
                type="number"
                className="ft-input"
                placeholder="0"
                value={newGoal.current}
                onChange={(e) => setNewGoal({ ...newGoal, current: e.target.value })}
              />
            </div>
            <div className="ft-field">
              <label>Target date</label>
              <input
                type="date"
                className="ft-input"
                value={newGoal.date}
                onChange={(e) => setNewGoal({ ...newGoal, date: e.target.value })}
              />
            </div>
          </div>
          <div className="ft-form-actions">
            <button type="submit" className="ft-btn">Save goal</button>
            <button type="button" className="ft-btn-outline" onClick={() => setShowForm(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <hr className="ft-rule-strong" />

      <section>
        <div className="ft-section-head">
          <h2>Active goals</h2>
        </div>

        <div className="ft-table-wrap">
          <table className="ft-table">
            <thead>
              <tr>
                <th>Goal</th>
                <th>Saved</th>
                <th>Target</th>
                <th style={{ width: '30%' }}>Progress</th>
                <th className="right">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="ft-td-muted">Loading goals...</td>
                </tr>
              ) : goals.length === 0 ? (
                <tr>
                  <td colSpan={5} className="ft-td-muted">
                    No savings goals yet. Click &ldquo;+ New goal&rdquo; to start tracking one.
                  </td>
                </tr>
              ) : (
                goals.map((goal, idx) => {
                  const pct = goal.target ? Math.min(100, Math.round((goal.current / goal.target) * 100)) : 0
                  return (
                    <tr key={goal.id}>
                      <td className="ft-td-primary">
                        {goal.name}
                        <span className="ft-td-sub">
                          Goal {String(idx + 1).padStart(2, '0')} · Target {formatDateShort(goal.date)}
                        </span>
                      </td>
                      <td className="ft-td-muted">{formatCurrency(goal.current)}</td>
                      <td className="ft-td-muted">{formatCurrency(goal.target)}</td>
                      <td>
                        <div className="ft-progress-track">
                          <div className="ft-progress-fill" style={{ width: `${pct}%` }} />
                        </div>
                        <div className="ft-progress-caption">{pct}% funded</div>
                      </td>
                      <td className="right">
                        <button
                          type="button"
                          className="ft-link-danger"
                          onClick={() => deleteGoal(goal.id)}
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

export default SavingsGoals
