import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest } from '../api'

function toTransactionView(transaction) {
  const amount = Number(transaction.amount)
  const [year, month, day] = String(transaction.transaction_date).slice(0, 10).split('-').map(Number)
  const dateObj = new Date(year, month - 1, day)
  return {
    ...transaction,
    date: dateObj.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
    merchant: transaction.merchant_name || transaction.description || 'Transaction',
    category: transaction.categories?.name || 'Uncategorized',
    type: amount >= 0 ? 'Income' : 'Expense',
    amount: Math.abs(amount),
  }
}

function todayDate() {
  const date = new Date()
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 10)
}

function formatCurrency(value) {
  return `₹${Math.abs(Number(value || 0)).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
}

function Transactions() {
  const navigate = useNavigate()
  const [transactions, setTransactions] = useState([])
  const [accounts, setAccounts] = useState([])
  const [accountId, setAccountId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [accountFilter, setAccountFilter] = useState('All')
  const [showForm, setShowForm] = useState(false)

  const [newTransaction, setNewTransaction] = useState({
    merchant: '',
    category: 'Food & Dining',
    type: 'Expense',
    amount: '',
    date: todayDate(),
  })

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      navigate('/login', { replace: true })
      return
    }

    Promise.all([apiRequest('/accounts'), apiRequest('/transactions')])
      .then(([storedAccounts, storedTransactions]) => {
        setAccounts(storedAccounts || [])
        setAccountId(storedAccounts[0]?.id || null)
        setTransactions((storedTransactions || []).map(toTransactionView))
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [navigate])

  const accountMap = Object.fromEntries(accounts.map((a) => [a.id, a.account_name]))
  const categories = Array.from(new Set(transactions.map((t) => t.category))).sort()

  const totalIncome = transactions
    .filter((t) => t.type === 'Income')
    .reduce((sum, t) => sum + t.amount, 0)

  const totalExpense = transactions
    .filter((t) => t.type === 'Expense')
    .reduce((sum, t) => sum + t.amount, 0)

  const netCashFlow = totalIncome - totalExpense
  const incomeCount = transactions.filter((t) => t.type === 'Income').length
  const expenseCount = transactions.filter((t) => t.type === 'Expense').length

  const filteredTransactions = transactions.filter((t) => {
    const matchesSearch = t.merchant.toLowerCase().includes(search.toLowerCase())
    const matchesCategory = category === 'All' || t.category === category
    const accName = accountMap[t.account_id] || 'Primary account'
    const matchesAccount = accountFilter === 'All' || accName === accountFilter
    return matchesSearch && matchesCategory && matchesAccount
  })

  async function addTransaction(e) {
    e.preventDefault()
    setError('')

    if (!newTransaction.merchant || !newTransaction.amount) {
      setError('Please fill all fields')
      return
    }

    if (Number(newTransaction.amount) <= 0) {
      setError('Amount must be greater than 0')
      return
    }

    if (!accountId) {
      setError('No account is available for this user.')
      return
    }

    try {
      const amount = Number(newTransaction.amount) * (newTransaction.type === 'Expense' ? -1 : 1)
      const transaction = await apiRequest('/transactions', {
        method: 'POST',
        body: JSON.stringify({
          account_id: accountId,
          category_name: newTransaction.category,
          amount,
          transaction_date: newTransaction.date,
          merchant_name: newTransaction.merchant,
          description: newTransaction.category,
        }),
      })
      setTransactions((current) => [toTransactionView(transaction), ...current])
      setNewTransaction({
        merchant: '',
        category: 'Food & Dining',
        type: 'Expense',
        amount: '',
        date: todayDate(),
      })
      setShowForm(false)
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function deleteTransaction(id) {
    setError('')
    try {
      await apiRequest(`/transactions/${id}`, { method: 'DELETE' })
      setTransactions((current) => current.filter((t) => t.id !== id))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const monthLabel = new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })

  return (
    <div>
      <header className="ft-page-head">
        <div>
          <h1>Transactions</h1>
          <p>Search, review, and manage your income and expenses.</p>
        </div>
        <div className="ft-head-right">
          <button type="button" className="ft-btn" onClick={() => setShowForm(!showForm)}>
            {showForm ? 'Close form' : '+ Add transaction'}
          </button>
        </div>
      </header>

      <section className="ft-kpi-strip">
        <div className="ft-kpi-cell">
          <span className="ft-micro-label">INCOME</span>
          <div className="ft-kpi-value green">{formatCurrency(totalIncome)}</div>
          <div className="ft-kpi-sub">{monthLabel}</div>
        </div>
        <div className="ft-kpi-cell">
          <span className="ft-micro-muted">EXPENSES</span>
          <div className="ft-kpi-value">{formatCurrency(totalExpense)}</div>
          <div className="ft-kpi-sub">{monthLabel}</div>
        </div>
        <div className="ft-kpi-cell">
          <span className="ft-micro-label">NET CASH FLOW</span>
          <div className={`ft-kpi-value ${netCashFlow >= 0 ? 'green' : ''}`}>
            {netCashFlow >= 0 ? `+${formatCurrency(netCashFlow)}` : `-${formatCurrency(netCashFlow)}`}
          </div>
          <div className="ft-kpi-sub">Income minus expenses</div>
        </div>
        <div className="ft-kpi-cell">
          <span className="ft-micro-muted">TRANSACTIONS</span>
          <div className="ft-kpi-value">{transactions.length}</div>
          <div className="ft-kpi-sub">
            {incomeCount} income · {expenseCount} expenses
          </div>
        </div>
      </section>

      {error && <p role="alert" className="ft-error">{error}</p>}

      {showForm && (
        <form className="ft-inline-form" onSubmit={addTransaction}>
          <h3>Add new transaction</h3>
          <div className="ft-form-grid">
            <div className="ft-field">
              <label>Merchant</label>
              <input
                type="text"
                className="ft-input"
                placeholder="Merchant or source"
                value={newTransaction.merchant}
                onChange={(e) => setNewTransaction({ ...newTransaction, merchant: e.target.value })}
              />
            </div>
            <div className="ft-field">
              <label>Category</label>
              <select
                className="ft-select"
                value={newTransaction.category}
                onChange={(e) => setNewTransaction({ ...newTransaction, category: e.target.value })}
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
                <option>Income</option>
              </select>
            </div>
            <div className="ft-field">
              <label>Type</label>
              <select
                className="ft-select"
                value={newTransaction.type}
                onChange={(e) => setNewTransaction({ ...newTransaction, type: e.target.value })}
              >
                <option>Expense</option>
                <option>Income</option>
              </select>
            </div>
            <div className="ft-field">
              <label>Amount (₹)</label>
              <input
                type="number"
                className="ft-input"
                placeholder="0"
                value={newTransaction.amount}
                onChange={(e) => setNewTransaction({ ...newTransaction, amount: e.target.value })}
              />
            </div>
            <div className="ft-field">
              <label>Date</label>
              <input
                type="date"
                className="ft-input"
                value={newTransaction.date}
                onChange={(e) => setNewTransaction({ ...newTransaction, date: e.target.value })}
              />
            </div>
          </div>
          <div className="ft-form-actions">
            <button type="submit" className="ft-btn">Save transaction</button>
            <button type="button" className="ft-btn-outline" onClick={() => setShowForm(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="ft-filter-bar">
        <div className="ft-filter-left">
          <input
            type="text"
            className="ft-input"
            placeholder="Search transactions"
            style={{ width: '220px' }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="ft-select"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="All">All categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
          <select
            className="ft-select"
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value)}
          >
            <option value="All">All accounts</option>
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.account_name}>{acc.account_name}</option>
            ))}
          </select>
        </div>
        <span className="ft-btn-outline" style={{ cursor: 'default' }}>
          {monthLabel}
        </span>
      </div>

      <div className="ft-table-wrap">
        <table className="ft-table">
          <thead>
            <tr>
              <th>Merchant</th>
              <th>Date</th>
              <th>Category</th>
              <th>Account</th>
              <th className="right">Amount</th>
              <th className="right" style={{ width: '70px' }}></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="ft-td-muted">Loading transactions...</td>
              </tr>
            ) : filteredTransactions.length === 0 ? (
              <tr>
                <td colSpan={6} className="ft-td-muted">No matching transactions found.</td>
              </tr>
            ) : (
              filteredTransactions.map((t) => (
                <tr key={t.id}>
                  <td className="ft-td-primary">{t.merchant}</td>
                  <td className="ft-td-muted">{t.date}</td>
                  <td className="ft-td-muted">{t.category}</td>
                  <td className="ft-td-muted">{accountMap[t.account_id] || 'Primary account'}</td>
                  <td className={`right ${t.type === 'Income' ? 'ft-amt-pos' : 'ft-amt-neg'}`}>
                    {t.type === 'Income' ? `+${formatCurrency(t.amount)}` : `-${formatCurrency(t.amount)}`}
                  </td>
                  <td className="right">
                    <button
                      type="button"
                      className="ft-link-danger"
                      onClick={() => deleteTransaction(t.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="ft-table-footer">
        <span>Showing {filteredTransactions.length} of {transactions.length} transactions</span>
        <span style={{ color: 'var(--ft-green)', fontWeight: 600 }}>Page 1 of 1</span>
      </div>
    </div>
  )
}

export default Transactions
