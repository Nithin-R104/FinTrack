import '../App.css'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest } from '../api'

function toTransactionView(transaction) {
  const amount = Number(transaction.amount)
  const [year, month, day] = String(transaction.transaction_date).slice(0, 10).split('-').map(Number)
  return {
    ...transaction,
    date: new Date(year, month - 1, day).toLocaleDateString('en-IN'),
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

function Transactions() {
  const navigate = useNavigate()
  const [transactions, setTransactions] = useState([])
  const [accountId, setAccountId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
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
      .then(([accounts, storedTransactions]) => {
        setAccountId(accounts[0]?.id || null)
        setTransactions(storedTransactions.map(toTransactionView))
      })
      .catch(requestError => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [navigate])

  const totalIncome = transactions
    .filter(transaction => transaction.type === 'Income')
    .reduce((sum, transaction) => sum + transaction.amount, 0)

  const totalExpense = transactions
    .filter(transaction => transaction.type === 'Expense')
    .reduce((sum, transaction) => sum + transaction.amount, 0)

  const filteredTransactions = transactions.filter(transaction => {
    const matchesSearch = transaction.merchant
      .toLowerCase()
      .includes(search.toLowerCase())

    const matchesCategory =
      category === 'All' || transaction.category === category

    return matchesSearch && matchesCategory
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
      setTransactions(current => [toTransactionView(transaction), ...current])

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
      setTransactions(current => current.filter(transaction => transaction.id !== id))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Transactions</h1>
          <p>View and manage all your financial transactions.</p>
        </div>

        <button
          className="primary-btn"
          onClick={() => setShowForm(!showForm)}
        >
          + Add Transaction
        </button>
      </div>

      <div className="transaction-summary">
        <div className="summary-card">
          <span>Total Income</span>
          <strong className="income-text">
            ₹{totalIncome.toLocaleString('en-IN')}
          </strong>
        </div>

        <div className="summary-card">
          <span>Total Expenses</span>
          <strong className="expense-text">
            ₹{totalExpense.toLocaleString('en-IN')}
          </strong>
        </div>

        <div className="summary-card">
          <span>Transactions</span>
          <strong>{transactions.length}</strong>
        </div>

        <div className="summary-card">
          <span>Balance</span>
          <strong>
            ₹{(totalIncome - totalExpense).toLocaleString('en-IN')}
          </strong>
        </div>
      </div>

      {error && <p role="alert">{error}</p>}

      {showForm && (
        <form className="transaction-form" onSubmit={addTransaction}>
          <h3>Add New Transaction</h3>

          <div className="form-grid">
            <div>
              <label>Merchant</label>
              <input
                type="text"
                placeholder="Merchant or source"
                value={newTransaction.merchant}
                onChange={e =>
                  setNewTransaction({
                    ...newTransaction,
                    merchant: e.target.value
                  })
                }
              />
            </div>

            <div>
              <label>Category</label>
              <select
                value={newTransaction.category}
                onChange={e =>
                  setNewTransaction({
                    ...newTransaction,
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
                <option>Income</option>
              </select>
            </div>

            <div>
              <label>Type</label>
              <select
                value={newTransaction.type}
                onChange={e =>
                  setNewTransaction({
                    ...newTransaction,
                    type: e.target.value
                  })
                }
              >
                <option>Expense</option>
                <option>Income</option>
              </select>
            </div>

            <div>
              <label>Amount</label>
              <input
                type="number"
                placeholder="Enter amount"
                value={newTransaction.amount}
                onChange={e =>
                  setNewTransaction({
                    ...newTransaction,
                    amount: e.target.value
                  })
                }
              />
            </div>

            <div>
              <label>Date</label>
              <input
                type="date"
                value={newTransaction.date}
                onChange={e => setNewTransaction({ ...newTransaction, date: e.target.value })}
              />
            </div>
          </div>

          <div className="form-actions">
  <button className="primary-btn" type="submit">
    Add Transaction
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

      <div className="transactions-container">
        <div className="filters">
          <input
            type="text"
            placeholder="🔍 Search merchant..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          <select
            value={category}
            onChange={e => setCategory(e.target.value)}
          >
            <option>All</option>
            <option>Food & Dining</option>
            <option>Shopping</option>
            <option>Transport</option>
            <option>Entertainment</option>
            <option>Bills</option>
            <option>Healthcare</option>
            <option>Income</option>
          </select>
        </div>

        <div className="table-wrapper">
          <table className="transaction-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Merchant</th>
                <th>Category</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredTransactions.map(transaction => (
                <tr key={transaction.id}>
                  <td>{transaction.date}</td>

                  <td>
                    <strong>{transaction.merchant}</strong>
                  </td>

                  <td>
                    <span className="category-badge">
                      {transaction.category}
                    </span>
                  </td>

                  <td>
                    <span
                      className={
                        transaction.type === 'Income'
                          ? 'type-income'
                          : 'type-expense'
                      }
                    >
                      {transaction.type}
                    </span>
                  </td>

                  <td
                    className={
                      transaction.type === 'Income'
                        ? 'amount-income'
                        : 'amount-expense'
                    }
                  >
                    {transaction.type === 'Income' ? '+' : '-'}₹
                    {transaction.amount.toLocaleString('en-IN')}
                  </td>

                  <td>
                    <button
                      className="delete-btn"
                      onClick={() => deleteTransaction(transaction.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredTransactions.length === 0 && (
            <div className="no-results">
              {loading ? 'Loading transactions...' : 'No transactions found.'}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Transactions