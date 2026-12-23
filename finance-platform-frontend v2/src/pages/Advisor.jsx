import '../App.css'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { apiRequest } from '../api'

function formatCurrency(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
}

function renderFormattedText(text) {
  if (!text) return null
  // Simple markdown-style rendering for bold and bullet lists
  const lines = text.split('\n')
  return lines.map((line, idx) => {
    // Check if line is a bullet
    const isBullet = line.trim().startsWith('•') || line.trim().startsWith('- ') || line.trim().startsWith('* ')
    const cleanLine = isBullet ? line.trim().replace(/^([•\-*]\s*)/, '') : line

    // Parse **bold** parts
    const parts = cleanLine.split(/(\*\*.*?\*\*)/g)
    const formattedParts = parts.map((part, pIdx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={pIdx}>{part.slice(2, -2)}</strong>
      }
      return part
    })

    if (isBullet) {
      return (
        <div key={idx} style={{ paddingLeft: '14px', margin: '4px 0', position: 'relative' }}>
          <span style={{ position: 'absolute', left: '2px', color: '#635bff' }}>•</span>
          {formattedParts}
        </div>
      )
    }

    return (
      <p key={idx} style={{ margin: line.trim() ? '6px 0' : '10px 0', minHeight: line.trim() ? 'auto' : '8px' }}>
        {formattedParts}
      </p>
    )
  })
}

function Advisor() {
  const navigate = useNavigate()
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [aiStatus, setAiStatus] = useState({ available: false, model: 'phi4-mini:latest' })
  const [healthData, setHealthData] = useState(null)
  const chatBottomRef = useRef(null)

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      navigate('/login', { replace: true })
      return
    }

    Promise.all([
      apiRequest('/ai/status').catch(() => ({ available: false })),
      apiRequest('/advisor/history').catch(() => []),
      apiRequest('/financial-health').catch(() => null),
    ])
      .then(([status, history, health]) => {
        setAiStatus(status)
        setHealthData(health)

        if (Array.isArray(history) && history.length > 0) {
          setMessages(
            history.map(item => ({
              id: item.id,
              sender: item.role === 'user' ? 'user' : 'ai',
              text: item.message,
              createdAt: item.created_at,
            }))
          )
        } else {
          const usingGemini = status?.provider === 'gemini' || status?.fallbackActive
          setMessages([
            {
              id: 'welcome',
              sender: 'ai',
              text: `Hello! I am your FinTrack AI Financial Advisor, powered by ${usingGemini ? '**Gemini Fallback**' : 'local **Phi-4-mini**'}.\n\nI analyze your real financial records—including transactions, monthly income, expense categories, and budgets—to provide accurate, grounded advice.\n\nHow can I help you today? You can choose a quick question below or ask anything about your finances.`,
            },
          ])
        }
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [navigate])

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, sending])

  async function handleSendMessage(messageText) {
    const textToSend = (messageText || input).trim()
    if (!textToSend || sending) return

    const tempUserId = `user-${Date.now()}`
    const newMessages = [...messages, { id: tempUserId, sender: 'user', text: textToSend }]
    setMessages(newMessages)
    setInput('')
    setSending(true)
    setError('')

    try {
      const response = await apiRequest('/advisor/chat', {
        method: 'POST',
        body: JSON.stringify({ message: textToSend }),
      })

      setMessages(current => [
        ...current,
        {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: response.reply,
          source: response.source,
          warning: response.warning,
        },
      ])

      // If backend returned updated snapshot, sync it
      if (response.contextSnapshot && healthData) {
        setHealthData(prev => ({
          ...prev,
          metrics: {
            ...prev.metrics,
            ...response.contextSnapshot,
          },
        }))
      }
    } catch (sendErr) {
      setMessages(current => [
        ...current,
        {
          id: `error-${Date.now()}`,
          sender: 'ai',
          text: `I encountered an issue processing your request: ${sendErr.message}. Please verify the local Phi-4-mini model is active and try again.`,
          isError: true,
        },
      ])
    } finally {
      setSending(false)
    }
  }

  async function handleClearHistory() {
    if (!window.confirm('Clear your conversation history with the AI Advisor?')) return
    try {
      await apiRequest('/advisor/history', { method: 'DELETE' })
      setMessages([
        {
          id: 'welcome-reset',
          sender: 'ai',
          text: `Conversation history cleared. I am ready with your latest financial records. Ask me anything!`,
        },
      ])
    } catch (clearErr) {
      setError(clearErr.message)
    }
  }

  const suggestions = [
    'Where is most of my money going?',
    'Can I afford a purchase of ₹5,000?',
    'Am I staying within my budgets?',
    'How can I improve my financial health score?',
    'What expenses can I reduce?',
    'Summarize my financial activity this month',
  ]

  const metrics = healthData?.metrics || {}
  const isGeminiFallback = aiStatus.available && (aiStatus.provider === 'gemini' || aiStatus.fallbackActive)
  const savingsRate = metrics.savingsRate !== null && metrics.savingsRate !== undefined ? metrics.savingsRate : null
  const budgetUsage = metrics.budgetAdherenceRate !== null && metrics.budgetAdherenceRate !== undefined ? Math.round(metrics.budgetAdherenceRate) : null
  const topCategory = metrics.topCategories?.[0] || null

  return (
    <div className="advisor-page">
      <div className="advisor-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
            <Link to="/dashboard" style={{ textDecoration: 'none', color: '#635bff', fontSize: '13px', fontWeight: '500' }}>
              ← Dashboard
            </Link>
          </div>
          <h1>AI Financial Advisor</h1>
          <p>
            {isGeminiFallback
              ? 'Personalized financial guidance powered by Gemini Fallback'
              : 'Personalized financial guidance powered locally by Phi-4-mini'}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div className={`ai-connection-pill ${aiStatus.available ? '' : 'offline'}`}>
            <span className={`ai-pulse-dot ${aiStatus.available ? '' : 'offline'}`}></span>
            {!aiStatus.available
              ? 'AI Offline (Rule Fallback)'
              : isGeminiFallback
                ? 'Gemini Fallback Active'
                : 'Local Phi-4-mini Active'}
          </div>

          {messages.length > 1 && (
            <button className="chat-clear-btn" onClick={handleClearHistory} title="Clear conversation history">
              Clear History
            </button>
          )}
        </div>
      </div>

      <div className="advisor-layout">
        <div className="advisor-chat">
          <div className="chat-header">
            <div className="advisor-avatar">✦</div>
            <div>
              <strong>FinTrack Advisor</strong>
              <span>
                {isGeminiFallback
                  ? 'Verified metrics • Gemini Fallback'
                  : 'Verified metrics • On-device Phi-4-mini'}
              </span>
            </div>
          </div>

          <div className="chat-messages">
            {messages.map(message => (
              <div
                className={message.sender === 'user' ? 'message user-message' : 'message ai-message'}
                key={message.id}
              >
                {message.sender === 'ai' && <div className="message-avatar">✦</div>}
                <div className="message-content">
                  {renderFormattedText(message.text)}
                  {message.source && (
                    <span className="message-source-badge">
                      Generated by{' '}
                      {message.source === 'phi4-mini'
                        ? 'Phi-4-mini (Local)'
                        : message.source.toLowerCase().includes('gemini')
                          ? `Gemini Fallback (${message.source})`
                          : 'Financial Rule Engine'}
                    </span>
                  )}
                </div>
              </div>
            ))}

            {sending && (
              <div className="message ai-message">
                <div className="message-avatar">✦</div>
                <div className="chat-typing-loader">
                  <span></span>
                  <span></span>
                  <span></span>
                  {isGeminiFallback
                    ? 'Gemini Fallback is analyzing your data...'
                    : 'Phi-4-mini is analyzing your data...'}
                </div>
              </div>
            )}
            <div ref={chatBottomRef} />
          </div>

          <div className="chat-suggestions">
            {suggestions.map(suggestion => (
              <button
                key={suggestion}
                onClick={() => handleSendMessage(suggestion)}
                disabled={sending}
              >
                {suggestion}
              </button>
            ))}
          </div>

          <div className="chat-input-area">
            <input
              type="text"
              placeholder="Ask a question about your spending, budgets, or savings..."
              value={input}
              onChange={event => setInput(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Enter') handleSendMessage()
              }}
              disabled={sending}
            />
            <button
              onClick={() => handleSendMessage()}
              disabled={sending || !input.trim()}
              style={{ opacity: sending || !input.trim() ? 0.6 : 1 }}
            >
              ↑
            </button>
          </div>
        </div>

        <div className="advisor-sidebar">
          <div className="advisor-stat-card">
            <span>Financial Health Score</span>
            <strong style={{ color: '#635bff' }}>
              {healthData ? `${healthData.score}/100` : '—'}
            </strong>
            <small>{healthData?.statusLabel || (healthData?.isProvisional ? 'Provisional' : 'Calculated')}</small>
          </div>

          <div className="advisor-context-card">
            <h3>Your Financial Snapshot</h3>
            <div>
              <span>Monthly Income</span>
              <strong>{formatCurrency(metrics.monthlyIncome)}</strong>
            </div>
            <div>
              <span>Monthly Spending</span>
              <strong>{formatCurrency(metrics.monthlySpending)}</strong>
            </div>
            <div>
              <span>Net Cash Flow</span>
              <strong style={{ color: (metrics.netFlow || 0) >= 0 ? '#10b981' : '#ef4444' }}>
                {formatCurrency(metrics.netFlow)}
              </strong>
            </div>
            <div>
              <span>Savings Rate</span>
              <strong>{savingsRate === null ? '—' : `${savingsRate.toFixed(1)}%`}</strong>
            </div>
            <div>
              <span>Budget Adherence</span>
              <strong>{budgetUsage === null ? 'No budgets' : `${budgetUsage}%`}</strong>
            </div>
            <div>
              <span>Total Balance</span>
              <strong>{formatCurrency(metrics.totalBalance)}</strong>
            </div>
          </div>

          <div className="advisor-tip">
            <span>💡</span>
            <div>
              <strong>Top Expense Category</strong>
              <p>
                {topCategory
                  ? `${topCategory.name}: ${formatCurrency(topCategory.amount)} (${topCategory.percentage}% of spending)`
                  : 'Add expenses to see your top category.'}
              </p>
            </div>
          </div>
        </div>
      </div>
      {error && <p role="alert" style={{ color: '#ef4444', marginTop: '10px' }}>{error}</p>}
    </div>
  )
}

export default Advisor
