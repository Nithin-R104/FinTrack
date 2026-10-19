import { useState, useEffect } from 'react';
import {
  Target,
  Plus,
  Trash2,
  Edit2,
  Calendar,
  AlertTriangle,
  ArrowUpRight,
} from 'lucide-react';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';

export default function SavingsGoals() {
  const { user } = useAuth();
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isContributeModalOpen, setIsContributeModalOpen] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [contributionAmount, setContributionAmount] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [form, setForm] = useState({
    goal_name: '',
    target_amount: '',
    current_amount: '',
    target_date: '',
  });

  async function loadGoals() {
    try {
      setLoading(true);
      const data = await api.getSavingsGoals(user?.id || 1);
      setGoals(data);
    } catch (err) {
      console.error('Failed to load savings goals:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadGoals();
  }, [user]);

  function openCreateModal() {
    setSelectedGoal(null);
    setForm({
      goal_name: '',
      target_amount: '',
      current_amount: '',
      target_date: '',
    });
    setIsModalOpen(true);
  }

  function openEditModal(goal) {
    setSelectedGoal(goal);
    setForm({
      goal_name: goal.goal_name || '',
      target_amount: String(goal.target || goal.target_amount || ''),
      current_amount: String(goal.current || goal.current_amount || 0),
      target_date: goal.target_date ? goal.target_date.split('T')[0] : '',
    });
    setIsModalOpen(true);
  }

  function openContributeModal(goal) {
    setSelectedGoal(goal);
    setContributionAmount('');
    setIsContributeModalOpen(true);
  }

  async function handleSaveGoal(e) {
    e.preventDefault();
    if (!form.goal_name.trim() || !form.target_amount) {
      alert('Please fill in goal name and target amount');
      return;
    }
    const targetAmt = Number(form.target_amount);
    const currAmt = Number(form.current_amount || 0);

    if (targetAmt <= 0) {
      alert('Target amount must be greater than zero');
      return;
    }

    try {
      setSubmitting(true);
      if (selectedGoal) {
        await api.updateSavingsGoal(selectedGoal.id, {
          goal_name: form.goal_name.trim(),
          target_amount: targetAmt,
          current_amount: currAmt,
          target_date: form.target_date || undefined,
        });
      } else {
        await api.createSavingsGoal({
          user_id: user?.id || 1,
          goal_name: form.goal_name.trim(),
          target_amount: targetAmt,
          current_amount: currAmt,
          target_date: form.target_date || undefined,
        });
      }
      setIsModalOpen(false);
      loadGoals();
    } catch (err) {
      alert('Failed to save savings goal: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddContribution(e) {
    e.preventDefault();
    const addAmt = Number(contributionAmount);
    if (!addAmt || addAmt <= 0) {
      alert('Please enter a valid contribution amount');
      return;
    }

    try {
      setSubmitting(true);
      const newTotal = Number(selectedGoal.current || selectedGoal.current_amount || 0) + addAmt;
      await api.updateSavingsGoal(selectedGoal.id, {
        current_amount: newTotal,
      });

      setIsContributeModalOpen(false);
      loadGoals();
    } catch (err) {
      alert('Failed to add contribution: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    try {
      await api.deleteSavingsGoal(id);
      setDeleteConfirmId(null);
      loadGoals();
    } catch (err) {
      alert('Failed to delete goal: ' + err.message);
    }
  }

  const totalTarget = goals.reduce((sum, g) => sum + Number(g.target || g.target_amount || 0), 0);
  const totalSaved = goals.reduce((sum, g) => sum + Number(g.current || g.current_amount || 0), 0);
  const remainingTarget = Math.max(0, totalTarget - totalSaved);
  const overallProgress = totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0;

  return (
    <Layout
      pageTitle="Savings Goals"
      pageSubtitle="Target-driven capital accumulation and milestone tracking."
    >
      {/* Overview Stat Cards */}
      <section className="stats-grid">
        <div className="stat-card compact">
          <span className="stat-label">Total Cumulative Target</span>
          <div className="stat-value">₹{totalTarget.toLocaleString('en-IN')}</div>
          <span className="stat-period">across {goals.length} target funds</span>
        </div>

        <div className="stat-card compact">
          <span className="stat-label">Total Saved Capital</span>
          <div className="stat-value text-success">₹{totalSaved.toLocaleString('en-IN')}</div>
          <span className="stat-period">{overallProgress}% of target achieved</span>
        </div>

        <div className="stat-card compact">
          <span className="stat-label">Remaining Gap</span>
          <div className="stat-value text-slate">₹{remainingTarget.toLocaleString('en-IN')}</div>
          <span className="stat-period">required to complete all goals</span>
        </div>

        <div className="stat-card compact highlight-card">
          <span className="stat-label">Milestone Completion</span>
          <div className="stat-value">{overallProgress}%</div>
          <span className="pill pill-success">Accelerating</span>
        </div>
      </section>

      {/* Header with Action */}
      <div className="section-action-header">
        <div>
          <h3>Active Financial Milestones</h3>
          <p>Monitor your progress toward long-term savings objectives</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>
          <Plus size={16} />
          <span>New Savings Goal</span>
        </button>
      </div>

      {/* Goals Grid */}
      {loading ? (
        <div className="card text-center py-8">
          <div className="loading-spinner-row">
            <div className="spinner" />
            <span>Loading savings progress...</span>
          </div>
        </div>
      ) : goals.length === 0 ? (
        <div className="card empty-state-card py-10">
          <Target size={40} className="text-muted" />
          <h3>No Savings Goals Yet</h3>
          <p>Create a dedicated goal to save for an emergency fund, travel, or equipment.</p>
          <button className="btn btn-primary" onClick={openCreateModal}>
            Create First Goal
          </button>
        </div>
      ) : (
        <div className="goals-cards-grid">
          {goals.map((g) => {
            const target = Number(g.target || g.target_amount);
            const current = Number(g.current || g.current_amount || 0);
            const remaining = Math.max(0, target - current);
            const pct = target > 0 ? Math.min(Math.round((current / target) * 100), 100) : 0;
            const isCompleted = current >= target;

            const dateStr = g.target_date
              ? new Date(g.target_date).toLocaleDateString('en-IN', {
                  month: 'short',
                  year: 'numeric',
                })
              : 'Open-ended';

            return (
              <div key={g.id} className="card goal-tile">
                <div className="goal-tile-header">
                  <div className="goal-title-group">
                    <div className="goal-icon-badge">
                      <Target size={18} />
                    </div>
                    <div>
                      <strong>{g.goal_name}</strong>
                      <span className="goal-date">
                        <Calendar size={12} /> Target: {dateStr}
                      </span>
                    </div>
                  </div>

                  <div className="tile-actions">
                    <button
                      className="action-icon-btn"
                      onClick={() => openEditModal(g)}
                      title="Edit Goal"
                    >
                      <Edit2 size={15} />
                    </button>
                    <button
                      className="action-icon-btn danger"
                      onClick={() => setDeleteConfirmId(g.id)}
                      title="Delete Goal"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <div className="goal-metric-row">
                  <div>
                    <span className="num-sub">Saved</span>
                    <h3 className="text-success">₹{current.toLocaleString('en-IN')}</h3>
                  </div>
                  <div className="text-right">
                    <span className="num-sub">Target</span>
                    <h3>₹{target.toLocaleString('en-IN')}</h3>
                  </div>
                </div>

                <div className="progress-track large">
                  <div
                    className={`progress-fill ${isCompleted ? 'success' : 'primary'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="goal-tile-footer">
                  <span className={`status-pill ${isCompleted ? 'pill-success' : 'pill-primary'}`}>
                    {isCompleted ? 'Milestone Reached! 🎉' : `${pct}% completed`}
                  </span>
                  <span className="goal-rem-text">
                    {isCompleted ? 'Fully Funded' : `₹${remaining.toLocaleString('en-IN')} left`}
                  </span>
                </div>

                <button
                  className="btn btn-secondary btn-full contribute-btn"
                  onClick={() => openContributeModal(g)}
                >
                  <ArrowUpRight size={15} />
                  <span>Deposit Funds</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Goal Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={selectedGoal ? 'Edit Savings Goal' : 'Create Savings Goal'}
      >
        <form onSubmit={handleSaveGoal} className="standard-form">
          <div className="form-group">
            <label>Goal Name *</label>
            <input
              type="text"
              placeholder="e.g. Emergency Fund, New Laptop, Vacation"
              required
              value={form.goal_name}
              onChange={(e) => setForm({ ...form, goal_name: e.target.value })}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Target Amount (₹) *</label>
              <input
                type="number"
                step="500"
                placeholder="e.g. 50000"
                required
                value={form.target_amount}
                onChange={(e) => setForm({ ...form, target_amount: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Initial Amount Saved (₹)</label>
              <input
                type="number"
                step="500"
                placeholder="0"
                value={form.current_amount}
                onChange={(e) => setForm({ ...form, current_amount: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Target Completion Date</label>
            <input
              type="date"
              value={form.target_date}
              onChange={(e) => setForm({ ...form, target_date: e.target.value })}
            />
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? 'Saving...' : selectedGoal ? 'Update Goal' : 'Create Goal'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Deposit / Contribution Modal */}
      <Modal
        isOpen={isContributeModalOpen}
        onClose={() => setIsContributeModalOpen(false)}
        title={`Add Deposit to ${selectedGoal?.goal_name || 'Goal'}`}
        maxWidth="440px"
      >
        <form onSubmit={handleAddContribution} className="standard-form">
          <p className="text-muted text-sm mb-4">
            Record a deposit contribution towards your goal. This will increase your recorded progress.
          </p>

          <div className="form-group">
            <label>Deposit Amount (₹) *</label>
            <input
              type="number"
              step="100"
              placeholder="e.g. 5000"
              required
              autoFocus
              value={contributionAmount}
              onChange={(e) => setContributionAmount(e.target.value)}
            />
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setIsContributeModalOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-success"
              disabled={submitting}
            >
              {submitting ? 'Adding...' : 'Confirm Deposit'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteConfirmId}
        onClose={() => setDeleteConfirmId(null)}
        title="Delete Savings Goal"
        maxWidth="420px"
      >
        <div className="delete-dialog-content">
          <AlertTriangle size={36} className="text-danger" />
          <p>
            Are you sure you want to delete this savings goal? Stored transactions in your ledger will not be deleted.
          </p>
          <div className="modal-actions">
            <button
              className="btn btn-secondary"
              onClick={() => setDeleteConfirmId(null)}
            >
              Cancel
            </button>
            <button
              className="btn btn-danger"
              onClick={() => handleDelete(deleteConfirmId)}
            >
              Delete Goal
            </button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
}