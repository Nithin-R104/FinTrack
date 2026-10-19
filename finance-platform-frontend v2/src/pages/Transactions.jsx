import { useState, useEffect } from 'react';
import {
  Search,
  Plus,
  Trash2,
  Edit2,
  ArrowUpRight,
  ArrowDownLeft,
  Calendar,
  Utensils,
  ShoppingBag,
  Car,
  Tv,
  Zap,
  Tag,
  AlertTriangle,
} from 'lucide-react';
import Layout from '../components/Layout';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';

export default function Transactions() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [form, setForm] = useState({
    merchant_name: '',
    category_name: 'Food & Dining',
    type: 'expense',
    amount: '',
    transaction_date: new Date().toISOString().split('T')[0],
    description: '',
  });

  async function loadTransactions() {
    try {
      setLoading(true);
      const data = await api.getTransactions({
        user_id: user?.id || 1,
        search: search.trim() || undefined,
        category_name: categoryFilter !== 'All' ? categoryFilter : undefined,
        type: typeFilter !== 'All' ? typeFilter : undefined,
      });
      setTransactions(data);
    } catch (err) {
      console.error('Error fetching transactions:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTransactions();
  }, [user, categoryFilter, typeFilter]);

  // Handle Search Debounce / Trigger
  function handleSearchSubmit(e) {
    e.preventDefault();
    loadTransactions();
  }

  function openCreateModal() {
    setEditingTx(null);
    setForm({
      merchant_name: '',
      category_name: 'Food & Dining',
      type: 'expense',
      amount: '',
      transaction_date: new Date().toISOString().split('T')[0],
      description: '',
    });
    setIsModalOpen(true);
  }

  function openEditModal(tx) {
    setEditingTx(tx);
    setForm({
      merchant_name: tx.merchant_name || '',
      category_name: tx.categories?.name || 'Food & Dining',
      type: tx.source || 'expense',
      amount: String(tx.amount || ''),
      transaction_date: tx.transaction_date ? tx.transaction_date.split('T')[0] : '',
      description: tx.description || '',
    });
    setIsModalOpen(true);
  }

  async function handleSaveTransaction(e) {
    e.preventDefault();
    if (!form.merchant_name || !form.amount) {
      alert('Please fill in required fields');
      return;
    }
    if (Number(form.amount) <= 0) {
      alert('Amount must be positive');
      return;
    }

    try {
      setSubmitting(true);
      if (editingTx) {
        await api.updateTransaction(editingTx.id, {
          merchant_name: form.merchant_name,
          category_name: form.category_name,
          type: form.type,
          amount: Number(form.amount),
          transaction_date: form.transaction_date,
          description: form.description,
        });
      } else {
        await api.createTransaction({
          user_id: user?.id || 1,
          merchant_name: form.merchant_name,
          category_name: form.category_name,
          type: form.type,
          amount: Number(form.amount),
          transaction_date: form.transaction_date,
          description: form.description,
        });
      }

      setIsModalOpen(false);
      loadTransactions();
    } catch (err) {
      alert('Failed to save transaction: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    try {
      await api.deleteTransaction(id);
      setDeleteConfirmId(null);
      loadTransactions();
    } catch (err) {
      alert('Failed to delete transaction: ' + err.message);
    }
  }

  function getCategoryIcon(catName = '') {
    const name = catName.toLowerCase();
    if (name.includes('food') || name.includes('dining')) return <Utensils size={15} />;
    if (name.includes('shop')) return <ShoppingBag size={15} />;
    if (name.includes('transport') || name.includes('car')) return <Car size={15} />;
    if (name.includes('entertain') || name.includes('netflix')) return <Tv size={15} />;
    if (name.includes('bill') || name.includes('electricity')) return <Zap size={15} />;
    return <Tag size={15} />;
  }

  // Calculate summaries
  const totalIncome = transactions
    .filter((t) => t.source === 'income')
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const totalExpense = transactions
    .filter((t) => t.source === 'expense')
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const netBalance = totalIncome - totalExpense;

  return (
    <Layout
      pageTitle="Transactions Ledger"
      pageSubtitle="Comprehensive record of income deposits and ledger expenses."
      onTransactionCreated={loadTransactions}
    >
      {/* Metric Cards Banner */}
      <section className="stats-grid">
        <div className="stat-card compact">
          <span className="stat-label">Total Inflow</span>
          <div className="stat-value text-success">
            +₹{totalIncome.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="stat-card compact">
          <span className="stat-label">Total Outflow</span>
          <div className="stat-value text-danger">
            -₹{totalExpense.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="stat-card compact">
          <span className="stat-label">Net Balance Delta</span>
          <div className="stat-value text-primary">
            ₹{netBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="stat-card compact">
          <span className="stat-label">Total Transactions</span>
          <div className="stat-value">{transactions.length}</div>
        </div>
      </section>

      {/* Filter and Search Bar */}
      <div className="table-controls-bar">
        <form className="search-form" onSubmit={handleSearchSubmit}>
          <Search size={17} className="search-icon" />
          <input
            type="text"
            placeholder="Search merchants, descriptions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="search-clear"
              onClick={() => {
                setSearch('');
                loadTransactions();
              }}
            >
              Clear
            </button>
          )}
        </form>

        <div className="filter-group">
          <div className="select-wrapper">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="All">All Categories</option>
              <option value="Food & Dining">Food & Dining</option>
              <option value="Shopping">Shopping</option>
              <option value="Transport">Transport</option>
              <option value="Entertainment">Entertainment</option>
              <option value="Bills & Utilities">Bills & Utilities</option>
              <option value="Healthcare">Healthcare</option>
              <option value="Education">Education</option>
              <option value="Income">Income</option>
            </select>
          </div>

          <div className="select-wrapper">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="All">All Types</option>
              <option value="expense">Expenses Only</option>
              <option value="income">Income Only</option>
            </select>
          </div>

          <button className="btn btn-primary" onClick={openCreateModal}>
            <Plus size={16} />
            <span>Add Transaction</span>
          </button>
        </div>
      </div>

      {/* Transactions Table Card */}
      <div className="card table-card">
        <div className="table-responsive">
          <table className="fintrack-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Merchant & Detail</th>
                <th>Category</th>
                <th>Type</th>
                <th className="text-right">Amount</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-6">
                    <div className="loading-spinner-row">
                      <div className="spinner" />
                      <span>Loading ledger records from database...</span>
                    </div>
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty-table-cell">
                    <p>No matching transactions found.</p>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setSearch('');
                        setCategoryFilter('All');
                        setTypeFilter('All');
                      }}
                    >
                      Reset Filters
                    </button>
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => {
                  const isIncome = tx.source === 'income';
                  const dateStr = new Date(tx.transaction_date).toLocaleDateString(
                    'en-IN',
                    { day: '2-digit', month: 'short', year: 'numeric' }
                  );
                  return (
                    <tr key={tx.id}>
                      <td className="date-cell">
                        <Calendar size={14} className="text-muted" />
                        <span>{dateStr}</span>
                      </td>

                      <td className="merchant-cell">
                        <strong>{tx.merchant_name || 'Unspecified'}</strong>
                        {tx.description && (
                          <small className="tx-desc">{tx.description}</small>
                        )}
                      </td>

                      <td>
                        <span className="category-pill">
                          {getCategoryIcon(tx.categories?.name)}
                          <span>{tx.categories?.name || 'General'}</span>
                        </span>
                      </td>

                      <td>
                        <span
                          className={`type-tag ${
                            isIncome ? 'income' : 'expense'
                          }`}
                        >
                          {isIncome ? (
                            <>
                              <ArrowDownLeft size={13} /> Income
                            </>
                          ) : (
                            <>
                              <ArrowUpRight size={13} /> Expense
                            </>
                          )}
                        </span>
                      </td>

                      <td
                        className={`amount-cell text-right ${
                          isIncome ? 'text-success' : 'text-slate'
                        }`}
                      >
                        <strong>
                          {isIncome ? '+' : '-'}₹
                          {Number(tx.amount).toLocaleString('en-IN', {
                            minimumFractionDigits: 2,
                          })}
                        </strong>
                      </td>

                      <td className="text-right actions-cell">
                        <button
                          className="action-icon-btn"
                          title="Edit Transaction"
                          onClick={() => openEditModal(tx)}
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          className="action-icon-btn danger"
                          title="Delete Transaction"
                          onClick={() => setDeleteConfirmId(tx.id)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Transaction Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingTx ? 'Edit Transaction' : 'Record New Transaction'}
      >
        <form onSubmit={handleSaveTransaction} className="standard-form">
          <div className="form-row">
            <div className="form-group">
              <label>Merchant / Payee *</label>
              <input
                type="text"
                placeholder="e.g. Swiggy, Amazon, Salary"
                required
                value={form.merchant_name}
                onChange={(e) =>
                  setForm({ ...form, merchant_name: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label>Transaction Type *</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                <option value="expense">Expense (-)</option>
                <option value="income">Income (+)</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Amount (₹) *</label>
              <input
                type="number"
                step="0.01"
                placeholder="0.00"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Category *</label>
              <select
                value={form.category_name}
                onChange={(e) =>
                  setForm({ ...form, category_name: e.target.value })
                }
              >
                <option value="Food & Dining">Food & Dining</option>
                <option value="Shopping">Shopping</option>
                <option value="Transport">Transport</option>
                <option value="Entertainment">Entertainment</option>
                <option value="Bills & Utilities">Bills & Utilities</option>
                <option value="Healthcare">Healthcare</option>
                <option value="Education">Education</option>
                <option value="Investments">Investments</option>
                <option value="Income">Income</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Date *</label>
              <input
                type="date"
                required
                value={form.transaction_date}
                onChange={(e) =>
                  setForm({ ...form, transaction_date: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label>Description / Notes</label>
              <input
                type="text"
                placeholder="Optional notes or receipt memo"
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />
            </div>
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
              {submitting ? 'Saving...' : editingTx ? 'Save Changes' : 'Record Transaction'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!deleteConfirmId}
        onClose={() => setDeleteConfirmId(null)}
        title="Confirm Deletion"
        maxWidth="420px"
      >
        <div className="delete-dialog-content">
          <AlertTriangle size={36} className="text-danger" />
          <p>
            Are you sure you want to permanently delete this transaction? This action will adjust your account balance.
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
              Delete Transaction
            </button>
          </div>
        </div>
      </Modal>
    </Layout>
  );
}