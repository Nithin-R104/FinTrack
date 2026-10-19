import { useState, useEffect } from 'react';
import {
  PieChart,
  Plus,
  Trash2,
  Edit3,
  Utensils,
  ShoppingBag,
  Car,
  Tv,
  Zap,
  Tag,
  ShieldAlert,
} from 'lucide-react';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';

export default function Budgets() {
  const { user } = useAuth();
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [form, setForm] = useState({
    category_name: 'Food & Dining',
    limit: '',
    period: 'monthly',
  });

  async function loadBudgets() {
    try {
      setLoading(true);
      const data = await api.getBudgets(user?.id || 1);
      setBudgets(data);
    } catch (err) {
      console.error('Failed to load budgets:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBudgets();
  }, [user]);

  function openCreateModal() {
    setEditingBudget(null);
    setForm({
      category_name: 'Food & Dining',
      limit: '',
      period: 'monthly',
    });
    setIsModalOpen(true);
  }

  function openEditModal(budget) {
    setEditingBudget(budget);
    setForm({
      category_name: budget.categories?.name || 'General',
      limit: String(budget.limit || budget.amount_limit || ''),
      period: budget.period || 'monthly',
    });
    setIsModalOpen(true);
  }

  async function handleSaveBudget(e) {
    e.preventDefault();
    const parsedLimit = Number(form.limit);
    if (!parsedLimit || parsedLimit <= 0) {
      alert('Please enter a valid positive budget allowance.');
      return;
    }

    try {
      setSubmitting(true);
      if (editingBudget) {
        await api.updateBudget(editingBudget.id, {
          amount_limit: parsedLimit,
          period: form.period,
        });
      } else {
        await api.createBudget({
          user_id: user?.id || 1,
          category_name: form.category_name,
          amount_limit: parsedLimit,
          period: form.period,
        });
      }
      setIsModalOpen(false);
      loadBudgets();
    } catch (err) {
      alert('Failed to save budget: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    try {
      await api.deleteBudget(id);
      setDeleteConfirmId(null);
      loadBudgets();
    } catch (err) {
      alert('Failed to delete budget: ' + err.message);
    }
  }

  function getCategoryIcon(catName = '') {
    const name = catName.toLowerCase();
    if (name.includes('food') || name.includes('dining')) return <Utensils size={17} />;
    if (name.includes('shop')) return <ShoppingBag size={17} />;
    if (name.includes('transport') || name.includes('car')) return <Car size={17} />;
    if (name.includes('entertain')) return <Tv size={17} />;
    if (name.includes('bill') || name.includes('util')) return <Zap size={17} />;
    return <Tag size={17} />;
  }

  const totalBudget = budgets.reduce((sum, b) => sum + Number(b.limit || b.amount_limit || 0), 0);
  const totalSpent = budgets.reduce((sum, b) => sum + Number(b.spent || 0), 0);
  const remainingTotal = Math.max(0, totalBudget - totalSpent);
  const overallPercentage = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;

  return (
    <Layout
      pageTitle="Budget Management"
      pageSubtitle="Set monthly category limits and control spending velocity."
      onTransactionCreated={loadBudgets}
    >
      {/* Overview Stat Cards */}
      <section className="stats-grid">
        <div className="stat-card compact">
          <span className="stat-label">Total Allocated</span>
          <div className="stat-value">₹{totalBudget.toLocaleString('en-IN')}</div>
          <span className="stat-period">across {budgets.length} categories</span>
        </div>

        <div className="stat-card compact">
          <span className="stat-label">Total Utilized</span>
          <div className="stat-value text-danger">₹{totalSpent.toLocaleString('en-IN')}</div>
          <span className="stat-period">{overallPercentage}% overall quota</span>
        </div>

        <div className="stat-card compact">
          <span className="stat-label">Remaining Safe Margin</span>
          <div className="stat-value text-success">₹{remainingTotal.toLocaleString('en-IN')}</div>
          <span className="stat-period">uncommitted cashflow</span>
        </div>

        <div className="stat-card compact highlight-card">
          <span className="stat-label">Budget Adherence</span>
          <div className="stat-value">{100 - Math.min(overallPercentage, 100)}%</div>
          <span className="pill pill-success">Disciplined</span>
        </div>
      </section>

      {/* Action Header */}
      <div className="section-action-header">
        <div>
          <h3>Category Spending Limits</h3>
          <p>Real-time calculation against registered debit transactions</p>
        </div>
        <button className="btn btn-primary" onClick={openCreateModal}>
          <Plus size={16} />
          <span>Create New Budget</span>
        </button>
      </div>

      {/* Budget Cards Grid */}
      {loading ? (
        <div className="card text-center py-8">
          <div className="loading-spinner-row">
            <div className="spinner" />
            <span>Calculating live category consumption...</span>
          </div>
        </div>
      ) : budgets.length === 0 ? (
        <div className="card empty-state-card py-10">
          <PieChart size={40} className="text-muted" />
          <h3>No Budgets Defined</h3>
          <p>Define category spending targets to avoid unplanned budget overruns.</p>
          <button className="btn btn-primary" onClick={openCreateModal}>
            Define First Budget
          </button>
        </div>
      ) : (
        <div className="budget-cards-grid">
          {budgets.map((b) => {
            const limit = Number(b.limit || b.amount_limit);
            const spent = Number(b.spent || 0);
            const remaining = Math.max(0, limit - spent);
            const isExceeded = spent > limit;
            const pct = limit > 0 ? Math.min(Math.round((spent / limit) * 100), 100) : 0;
            const isWarning = pct >= 80 && !isExceeded;

            return (
              <div key={b.id} className="card budget-tile">
                <div className="budget-tile-header">
                  <div className="cat-title-block">
                    <div className="cat-icon-box">
                      {getCategoryIcon(b.categories?.name)}
                    </div>
                    <div>
                      <strong>{b.categories?.name || 'Category'}</strong>
                      <span className="period-tag">Monthly Plan</span>
                    </div>
                  </div>

                  <div className="tile-actions">
                    <button
                      className="action-icon-btn"
                      onClick={() => openEditModal(b)}
                      title="Adjust Limit"
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      className="action-icon-btn danger"
                      onClick={() => setDeleteConfirmId(b.id)}
                      title="Delete Budget"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <div className="budget-numbers-row">
                  <div>
                    <span className="num-sub">Spent</span>
                    <h4 className={isExceeded ? 'text-danger' : 'text-slate'}>
                      ₹{spent.toLocaleString('en-IN')}
                    </h4>
                  </div>
                  <div className="text-right">
                    <span className="num-sub">Limit</span>
                    <h4>₹{limit.toLocaleString('en-IN')}</h4>
                  </div>
                </div>

                <div className="progress-track large">
                  <div
                    className={`progress-fill ${
                      isExceeded ? 'danger' : isWarning ? 'warning' : 'primary'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="budget-tile-footer">
                  <span className={`status-pill ${isExceeded ? 'pill-danger' : isWarning ? 'pill-warning' : 'pill-success'}`}>
                    {isExceeded ? 'Exceeded Limit' : `${pct}% Utilized`}
                  </span>
                  <span className="remaining-text">
                    {isExceeded ? (
                      <span className="text-danger">₹{(spent - limit).toLocaleString('en-IN')} over</span>
                    ) : (
                      `₹${remaining.toLocaleString('en-IN')} remaining`
                    )}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Budget Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingBudget ? 'Adjust Budget Limit' : 'Configure New Budget'}
      >
        <form onSubmit={handleSaveBudget} className="standard-form">
          <div className="form-group">
            <label>Category *</label>
            <select
              value={form.category_name}
              disabled={!!editingBudget}
              onChange={(e) => setForm({ ...form, category_name: e.target.value })}
            >
              <option value="Food & Dining">Food & Dining</option>
              <option value="Shopping">Shopping</option>
              <option value="Transport">Transport</option>
              <option value="Entertainment">Entertainment</option>
              <option value="Bills & Utilities">Bills & Utilities</option>
              <option value="Healthcare">Healthcare</option>
              <option value="Education">Education</option>
              <option value="Investments">Investments</option>
            </select>
          </div>

          <div className="form-group">
            <label>Monthly Spending Limit (₹) *</label>
            <input
              type="number"
              step="100"
              placeholder="e.g. 10000"
              required
              value={form.limit}
              onChange={(e) => setForm({ ...form, limit: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label>Budget Period</label>
            <select
              value={form.period}
              onChange={(e) => setForm({ ...form, period: e.target.value })}
            >
              <option value="monthly">Monthly Cycle</option>
              <option value="quarterly">Quarterly</option>
            </select>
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
              {submitting ? 'Saving...' : editingBudget ? 'Save Changes' : 'Create Budget'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteConfirmId}
        onClose={() => setDeleteConfirmId(null)}
        title="Remove Budget Target"
        maxWidth="420px"
      >
        <div className="delete-dialog-content">
          <ShieldAlert size={36} className="text-danger" />
          <p>
            Are you sure you want to remove this budget target? You can always create another target later.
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
              Remove Budget
            </button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
}