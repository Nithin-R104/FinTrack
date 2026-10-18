import '../App.css'
import { useState } from 'react'

function Transactions() {
  const [transactions, setTransactions] = useState([
    {
      id: 1,
      date: '15 Sep 2026',
      merchant: 'Swiggy',
      category: 'Food & Dining',
      type: 'Expense',
      amount: 450
    },
    {
      id: 2,
      date: '14 Sep 2026',
      merchant: 'Amazon',
      category: 'Shopping',
      type: 'Expense',
      amount: 2499
    },
    {
      id: 3,
      date: '12 Sep 2026',
      merchant: 'Uber',
      category: 'Transport',
      type: 'Expense',
      amount: 380
    },
    {
      id: 4,
      date: '10 Sep 2026',
      merchant: 'Netflix',
      category: 'Entertainment',
      type: 'Expense',
      amount: 649
    },
    {
      id: 5,
      date: '01 Sep 2026',
      merchant: 'Salary',
      category: 'Income',
      type: 'Income',
      amount: 65000
    }
  ])

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [showForm, setShowForm] = useState(false)

  const [newTransaction, setNewTransaction] = useState({
    merchant: '',
    category: 'Food & Dining',
    type: 'Expense',
    amount: ''
  })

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

  function addTransaction(e) {
  e.preventDefault()

  if (!newTransaction.merchant || !newTransaction.amount) {
    alert('Please fill all fields')
    return
  }

  if (Number(newTransaction.amount) <= 0) {
    alert('Amount must be greater than 0')
    return
  }

    const transaction = {
      id: Date.now(),
      date: '15 Sep 2026',
      merchant: newTransaction.merchant,
      category: newTransaction.category,
      type: newTransaction.type,
      amount: Number(newTransaction.amount)
    }

    setTransactions([transaction, ...transactions])

    setNewTransaction({
      merchant: '',
      category: 'Food & Dining',
      type: 'Expense',
      amount: ''
    })

    setShowForm(false)
  }

  function deleteTransaction(id) {
    setTransactions(
      transactions.filter(transaction => transaction.id !== id)
    )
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
              No transactions found.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Transactions