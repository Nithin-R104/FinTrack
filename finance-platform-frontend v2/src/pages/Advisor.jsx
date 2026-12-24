import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiRequest } from '../api'

function formatCurrency(value) {
  return `₹${Math.abs(Number(value || 0)).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
}

function renderFormattedText(text) {
  if (!text) return null
  const lines = text.split('\n')
  return lines.map((line, idx) => {
    const isBullet =
      line.trim().startsWith('•') ||
      line.trim().startsWith('- ') ||
      line.trim().startsWith('* ')
    const cleanLine = isBullet ? line.trim().replace(/^([•\-*]\s*)/, '') : line
    const parts = cleanLine.split(/(\*\*.*?\*\*)/g)
    const formatted = parts.map((part, pIdx) =>
      part.startsWith('**') && part.endsWith('**') ? (
        <strong key={pIdx}>{part.slice(2, -2)}</strong>
      ) : (
        part
      )
    )
    if (isBullet) {
      return (
        <div key={idx} style={{ paddingLeft: '14px', margin: '4px 0', position: 'relative' }}>
          <span style={{ position: 'absolute', left: 0, color: 'var(--ft-green)' }}>•</span>
          {formatted}
        </div>
      )
    }
    return (
      <p key={idx} style={{ margin: line.trim() ? '6px 0' : '8px 0' }}>
        {formatted}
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
            history.map((item) => ({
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
              text: `Ask anything about your spending, budgets, or savings goals. Responses are grounded in your FinTrack ledger (${usingGemini ? 'Gemini Fallback' : 'Phi-4-mini'}).`,
            },
          ])
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [navigate])

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, sending])

  async function handleSendMessage(messageText) {
    const textToSend = (messageText || input).trim()
    if (!textToSend || sending) return

    setMessages((prev) => [...prev, { id: `user-${Date.now()}`, sender: 'user', text: textToSend }])
    setInput('')
    setSending(true)
    setError('')

    try {
      const response = await apiRequest('/advisor/chat', {
        method: 'POST',
        body: JSON.stringify({ message: textToSend }),
      })

      setMessages((current) => [
        ...current,
        {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: response.reply,
          source: response.source,
          warning: response.warning,
        },
      ])

      if (response.contextSnapshot && healthData) {
        setHealthData((prev) => ({
          ...prev,
          metrics: { ...prev.metrics, ...response.contextSnapshot },
        }))
      }
    } catch (sendErr) {
      setMessages((current) => [
        ...current,
        {
          id: `error-${Date.now()}`,
          sender: 'ai',
          text: `Unable to process your request: ${sendErr.message}`,
          isError: true,
        },
      ])
    } finally {
      setSending(false)
    }
  }

  async function handleClearHistory() {
    if (!window.confirm('Start a new chat and clear conversation history?')) return
    try {
      await apiRequest('/advisor/history', { method: 'DELETE' })
      setMessages([
        {
          id: 'welcome-reset',
          sender: 'ai',
          text: 'Conversation cleared. Ask anything about your spending, budgets, or goals.',
        },
      ])
    } catch (clearErr) {
      setError(clearErr.message)
    }
  }

  const suggestions = [
    'Review my budgets',
    'Summarize my savings',
    'Where is most of my money going?',
    'How can I improve my financial health score?',
  ]

  const now = new Date()
  const monthName = now.toLocaleDateString('en-IN', { month: 'long' })
  const metrics = healthData?.metrics || {}
  const isGeminiFallback =
    aiStatus.available && (aiStatus.provider === 'gemini' || aiStatus.fallbackActive)
  const providerLabel = !aiStatus.available
    ? 'RULE FALLBACK'
    : isGeminiFallback
      ? 'GEMINI FALLBACK'
      : 'LOCAL PHI-4-MINI'

  const monthlyIncome = Number(metrics.totalIncome ?? metrics.monthlyIncome ?? 0)
  const monthlyExpenses = Number(metrics.totalExpenses ?? metrics.monthlySpending ?? 0)
  const netFlow = monthlyIncome - monthlyExpenses

  return (
    <div>
      <header className="ft-page-head">
        <div>
          <h1>AI Financial Advisor</h1>
          <p>Ask questions about your spending, budgets, and goals.</p>
        </div>
        <div className="ft-head-right">
          <span className="ft-micro-label">{providerLabel}</span>
          <button type="button" className="ft-btn" onClick={handleClearHistory}>
            + New chat
          </button>
        </div>
      </header>

      {error && <p role="alert" className="ft-error">{error}</p>}

      <section className="ft-split">
        <div className="ft-split-left">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'baseline',
              paddingBottom: '14px',
              borderBottom: '1px solid var(--ft-rule)',
            }}
          >
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 600 }}>
              {monthName} spending review
            </h2>
            <span className="ft-micro-label">{providerLabel}</span>
          </div>

          <div className="ft-chat-stream">
            {loading ? (
              <div className="ft-chat-turn ft-td-muted">Loading conversation...</div>
            ) : (
              messages.map((message) => (
                <div className="ft-chat-turn" key={message.id}>
                  <div className={message.sender === 'user' ? 'ft-micro-muted' : 'ft-micro-label'}>
                    {message.sender === 'user'
                      ? 'YOU'
                      : message.source?.toLowerCase().includes('gemini')
                        ? `FINTRACK ADVISOR · GEMINI FALLBACK (${message.source})`
                        : message.source === 'phi4-mini'
                          ? 'FINTRACK ADVISOR · PHI-4-MINI'
                          : 'FINTRACK ADVISOR'}
                  </div>
                  <div
                    className={
                      message.sender === 'user' ? 'ft-chat-turn-user' : 'ft-chat-turn-ai'
                    }
                  >
                    {renderFormattedText(message.text)}
                  </div>
                </div>
              ))
            )}

            {sending && (
              <div className="ft-chat-turn">
                <div className="ft-micro-label">FINTRACK ADVISOR</div>
                <div className="ft-chat-turn-ai ft-td-muted">
                  {isGeminiFallback
                    ? 'Gemini Fallback is analyzing your finances...'
                    : 'Analyzing your finances...'}
                </div>
              </div>
            )}
            <div ref={chatBottomRef} />
          </div>

          <div className="ft-chat-chips">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                className="ft-btn-outline"
                disabled={sending}
                onClick={() => handleSendMessage(s)}
              >
                {s}
              </button>
            ))}
          </div>

          <form
            className="ft-chat-composer"
            onSubmit={(e) => {
              e.preventDefault()
              handleSendMessage()
            }}
          >
            <input
              type="text"
              placeholder="Ask about your finances..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending}
            />
            <button type="submit" className="ft-btn" disabled={sending || !input.trim()}>
              Send ↑
            </button>
          </form>

          <p style={{ margin: '10px 0 0', fontSize: '11.5px', color: 'var(--ft-subtle)' }}>
            AI responses can be incorrect. Check important details before acting.
          </p>
        </div>

        <div className="ft-split-right">
          <h2 style={{ margin: '0 0 4px', fontSize: '18px', fontWeight: 600 }}>
            {monthName} at a glance
          </h2>
          <p style={{ margin: '0 0 12px', fontSize: '12px', color: 'var(--ft-muted)' }}>
            Figures used in this conversation
          </p>

          <hr className="ft-rule" style={{ margin: '0 0 4px' }} />

          <div className="ft-glance-row">
            <span className="ft-micro-label">MONTHLY INCOME</span>
            <div className="ft-glance-val green">{formatCurrency(monthlyIncome)}</div>
          </div>

          <div className="ft-glance-row">
            <span className="ft-micro-muted">MONTHLY EXPENSES</span>
            <div className="ft-glance-val">{formatCurrency(monthlyExpenses)}</div>
          </div>

          <div className="ft-glance-row">
            <span className="ft-micro-label">NET CASH FLOW</span>
            <div className={`ft-glance-val ${netFlow >= 0 ? 'green' : ''}`}>
              {netFlow < 0 ? `-${formatCurrency(netFlow)}` : formatCurrency(netFlow)}
            </div>
          </div>

          <div className="ft-glance-row" style={{ borderBottom: 'none' }}>
            <span className="ft-micro-muted">FINANCIAL HEALTH</span>
            <div className="ft-glance-val">
              {healthData ? `${healthData.score} / 100` : '—'}
            </div>
          </div>

          <p style={{ margin: '12px 0 0', fontSize: '12px', color: 'var(--ft-muted)' }}>
            Context is drawn from your FinTrack transactions and budgets.
          </p>
        </div>
      </section>
    </div>
  )
}

export default Advisor
