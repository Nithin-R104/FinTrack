import '../App.css'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest } from '../api'

function formatCurrency(value) {
  return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
}

function Advisor() {
  const navigate = useNavigate()
  const [transactions, setTransactions] = useState([])
  const [budgets, setBudgets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [input, setInput] = useState('')
  const messageSequence = useRef(0)
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'ai',
      text: 'Ask about your recorded income, expenses, categories, or budgets. Insights use your saved data.',
    },
  ])

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      navigate('/login', { replace: true })
      return
    }

    Promise.all([apiRequest('/transactions'), apiRequest('/budgets')])
      .then(([storedTransactions, storedBudgets]) => {
        setTransactions(storedTransactions)
        setBudgets(storedBudgets)
      })
      .catch(requestError => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [navigate])

  const now = new Date()
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const monthlyTransactions = transactions.filter(transaction =>
    String(transaction.transaction_date).startsWith(monthKey)
  )
  const monthlyIncome = monthlyTransactions
    .filter(transaction => Number(transaction.amount) > 0)
    .reduce((sum, transaction) => sum + Number(transaction.amount), 0)
  const monthlySpending = monthlyTransactions
    .filter(transaction => Number(transaction.amount) < 0)
    .reduce((sum, transaction) => sum + Math.abs(Number(transaction.amount)), 0)
  const savingsRate = monthlyIncome
    ? ((monthlyIncome - monthlySpending) / monthlyIncome) * 100
    : null
  const categoryTotals = Object.entries(monthlyTransactions
    .filter(transaction => Number(transaction.amount) < 0)
    .reduce((totals, transaction) => {
      const category = transaction.categories?.name || 'Uncategorized'
      totals[category] = (totals[category] || 0) + Math.abs(Number(transaction.amount))
      return totals
    }, {}))
    .sort((left, right) => right[1] - left[1])
  const budgetLimit = budgets.reduce((sum, budget) => sum + Number(budget.amount_limit), 0)
  const budgetSpent = budgets.reduce((sum, budget) => {
    const categorySpent = monthlyTransactions
      .filter(transaction => transaction.category_id === budget.category_id && Number(transaction.amount) < 0)
      .reduce((categorySum, transaction) => categorySum + Math.abs(Number(transaction.amount)), 0)
    return sum + categorySpent
  }, 0)
  const budgetUsage = budgetLimit ? Math.round((budgetSpent / budgetLimit) * 100) : null

  function getReply(message) {
    const text = message.toLowerCase()
    if (text.includes('save') || text.includes('health')) {
      if (!monthlyTransactions.length) return 'There is no activity recorded this month yet, so I cannot calculate cash flow or a savings rate.'
      if (!monthlyIncome) return `Recorded expenses are ${formatCurrency(monthlySpending)} this month, but no income is recorded, so a savings rate is unavailable.`
      return `Recorded income is ${formatCurrency(monthlyIncome)} and expenses are ${formatCurrency(monthlySpending)} this month. Your calculated savings rate is ${savingsRate.toFixed(1)}%.`
    }
    if (text.includes('spend')) {
      if (!categoryTotals.length) return 'No expenses are recorded for this month yet.'
      const [name, amount] = categoryTotals[0]
      return `Your highest recorded spending category is ${name} at ${formatCurrency(amount)}.`
    }
    if (text.includes('budget')) {
      if (!budgets.length) return 'No budgets are set up yet. Create a budget to compare it with your recorded expenses.'
      return `Your ${budgets.length} budgets total ${formatCurrency(budgetLimit)}. Matching expenses are ${formatCurrency(budgetSpent)}, or ${budgetUsage}% of the combined limit this month.`
    }
    if (!monthlyTransactions.length) return 'No transactions are recorded this month yet. Add real transactions to see insights.'
    return `You have ${monthlyTransactions.length} transactions recorded this month: ${formatCurrency(monthlyIncome)} income and ${formatCurrency(monthlySpending)} in expenses.`
  }

  function sendMessage(message = input) {
    const question = message.trim()
    if (!question) return

    messageSequence.current += 1
    const timestamp = messageSequence.current
    setMessages(current => [
      ...current,
      { id: timestamp, sender: 'user', text: question },
      { id: timestamp + 1, sender: 'ai', text: getReply(question) },
    ])
    setInput('')
  }

  const suggestions = [
    'How can I save more money?',
    'Where am I spending the most?',
    'Am I following my budget?',
    'How is my financial health?',
  ]

  return (
    <div className="advisor-page">
      <div className="advisor-header">
        <div>
          <h1>Financial Insights</h1>
          <p>Answers are calculated from your recorded activity.</p>
        </div>
        <div className="ai-status">
          <span></span>
          {loading ? 'Loading data' : error ? 'Data unavailable' : 'Data connected'}
        </div>
      </div>

      <div className="advisor-layout">
        <div className="advisor-chat">
          <div className="chat-header">
            <div className="advisor-avatar">✦</div>
            <div>
              <strong>FinTrack Insights</strong>
              <span>Based on saved transactions and budgets</span>
            </div>
          </div>

          <div className="chat-messages">
            {messages.map(message => (
              <div className={message.sender === 'user' ? 'message user-message' : 'message ai-message'} key={message.id}>
                {message.sender === 'ai' && <div className="message-avatar">✦</div>}
                <div className="message-content">{message.text}</div>
              </div>
            ))}
          </div>

          <div className="chat-suggestions">
            {suggestions.map(suggestion => (
              <button key={suggestion} onClick={() => sendMessage(suggestion)}>
                {suggestion}
              </button>
            ))}
          </div>

          <div className="chat-input-area">
            <input
              type="text"
              placeholder="Ask about your finances..."
              value={input}
              onChange={event => setInput(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Enter') sendMessage()
              }}
            />
            <button onClick={() => sendMessage()}>↑</button>
          </div>
        </div>

        <div className="advisor-sidebar">
          <div className="advisor-stat-card">
            <span>Savings Rate</span>
            <strong>{savingsRate === null ? '—' : `${savingsRate.toFixed(1)}%`}</strong>
            <small>{savingsRate === null ? 'No income recorded' : 'Current month'}</small>
          </div>

          <div className="advisor-context-card">
            <h3>Your Financial Snapshot</h3>
            <div><span>Monthly Income</span><strong>{formatCurrency(monthlyIncome)}</strong></div>
            <div><span>Monthly Spending</span><strong>{formatCurrency(monthlySpending)}</strong></div>
            <div><span>Savings Rate</span><strong>{savingsRate === null ? '—' : `${savingsRate.toFixed(1)}%`}</strong></div>
            <div><span>Budget Usage</span><strong>{budgetUsage === null ? '—' : `${budgetUsage}%`}</strong></div>
          </div>

          <div className="advisor-tip">
            <span>💡</span>
            <div>
              <strong>Top Expense Category</strong>
              <p>{categoryTotals[0] ? `${categoryTotals[0][0]}: ${formatCurrency(categoryTotals[0][1])}` : 'Add expenses to see your top category.'}</p>
            </div>
          </div>
        </div>
      </div>
      {error && <p role="alert">{error}</p>}
    </div>
  )
}

export default Advisor
