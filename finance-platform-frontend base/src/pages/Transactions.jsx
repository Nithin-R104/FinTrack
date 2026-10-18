import '../App.css'
import { useState, useEffect } from 'react'
import api from '../api/axios'

function Transactions() {
  const [transactions, setTransactions] = useState([])
  const [accountId, setAccountId] = useState(null)
  const [loading, setLoading] = useState(true)

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [showForm, setShowForm] = useState(false)

  const [newTransaction, setNewTransaction] = useState({
    merchant: '',
    category: 'Food & Dining',
    type: 'Expense',
    amount: ''
  })

  const user = JSON.parse(localStorage.getItem('user'))

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)

      const accountsRes = await api.get('/accounts')
      const myAccount = accountsRes.data.find(acc => acc.user_id === user.id)

      if (!myAccount) {
        alert('No account found for this user. Please create an account first.')
        setLoading(false)
        return
      }
      setAccountId(myAccount.id)

      const transactionsRes = await api.get('/transactions')
      const myTransactions = transactionsRes.data.filter(
        t => t.account_id === myAccount.id
      )
      setTransactions(myTransactions)
    } catch (err) {
      console.error(err)
      alert('Failed to load transactions')
    } finally {
      setLoading(false)
    }
  }

  const totalIncome = transactions
    .filter(t => Number(t.amount) > 0)
    .reduce((sum, t) => sum + Number(t.amount), 0)

  const totalExpense = transactions
    .filter(t => Number(t.amount) < 0)
    .reduce((sum, t) => sum + Math.abs(Number(t.amount)), 0)

  const filteredTransactions = transactions.filter(t => {
    const matchesSearch = (t.merchant_name || '')
      .toLowerCase()
      .includes(search.toLowerCase())

    const matchesCategory = category === 'All'

    return matchesSearch && matchesCategory
  })

  async function addTransaction(e) {
    e.preventDefault()

    if (!newTransaction.merchant || !newTransaction.amount) {
      alert('Please fill all fields')
      return
    }

    if (Number(newTransaction.amount) <= 0) {
      alert('Amount must be greater than 0')
      return
    }

    if (!accountId) {
      alert('Still loading your account, please wait.')
      return
    }

    const signedAmount =
      newTransaction.type === 'Expense'
        ? -Number(newTransaction.amount)
        : Number(newTransaction.amount)

    try {
      await api.post('/transactions', {
        account_id: accountId,
        user_id: user.id,
        category_name: newTransaction.category,
        amount: signedAmount,
        transaction_date: new Date().toISOString(),
        merchant_name: newTransaction.merchant,
        description: newTransaction.category,
      })

      setNewTransaction({
        merchant: '',
        category: 'Food & Dining',
        type: 'Expense',
        amount: ''
      })
      setShowForm(false)

      loadData()
    } catch (err) {
      console.error(err)
      alert('Failed to add transaction')
    }
  }

  async function deleteTransaction(id) {
    try {
      await api.delete(`/transactions/${id}`)
      setTransactions(transactions.filter(t => t.id !== id))
    } catch (err) {
      console.error(err)
      alert('Failed to delete transaction')
    }
  }

  if (loading) {
    return <div className="page"><p>Loading transactions...</p></div>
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

      {showForm && (
        <form className="transaction-form" onSubmit={addTransaction}>
          <h3>Add New Transaction</h3>

          <div className="form-grid">
            <div>
              <label>Merchant</label>
              <input
                type="text"
                placeholder="e.g. Swiggy"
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
          </select>
        </div>

        <div className="table-wrapper">
          <table className="transaction-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Merchant</th>
                <th>Description</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredTransactions.map(t => {
                const isIncome = Number(t.amount) > 0
                return (
                  <tr key={t.id}>
                    <td>{new Date(t.transaction_date).toLocaleDateString('en-IN')}</td>

                    <td>
                      <strong>{t.merchant_name}</strong>
                    </td>

                    <td>
                      <span className="category-badge">
                        {t.description}
                      </span>
                    </td>

                    <td>
                      <span className={isIncome ? 'type-income' : 'type-expense'}>
                        {isIncome ? 'Income' : 'Expense'}
                      </span>
                    </td>

                    <td className={isIncome ? 'amount-income' : 'amount-expense'}>
                      {isIncome ? '+' : '-'}₹
                      {Math.abs(Number(t.amount)).toLocaleString('en-IN')}
                    </td>

                    <td>
                      <button
                        className="delete-btn"
                        onClick={() => deleteTransaction(t.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          {filteredTransactions.length === 0 && (
            <div className="no-results">
              No transactions found.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Transactions