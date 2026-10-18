import '../App.css'
import { useState } from 'react'

function Advisor() {
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'ai',
      text: 'Hello! I am your AI Financial Advisor. I can help you understand your spending, budgets, savings and financial goals.'
    }
  ])

  const [input, setInput] = useState('')

  const suggestions = [
    'How can I save more money?',
    'Where am I spending the most?',
    'Am I following my budget?',
    'How is my financial health?'
  ]

  function getReply(message) {
    const text = message.toLowerCase()

    if (text.includes('save')) {
      return 'Based on your recent activity, you are saving around 56% of your monthly income. You could increase your savings further by reducing shopping and entertainment expenses.'
    }

    if (text.includes('spending') || text.includes('spend')) {
      return 'Your highest spending categories are Shopping at ₹7,200 and Food & Dining at ₹6,450. These are the areas where you have the most opportunity to reduce expenses.'
    }

    if (text.includes('budget')) {
      return 'Your overall budget adherence is currently 91%. Most categories are within their limits, but your Shopping budget is getting close to its monthly limit.'
    }

    if (text.includes('health')) {
      return 'Your current Financial Health Score is 82/100, which is Excellent. Your strong savings rate and good budget adherence are contributing positively to your score.'
    }

    return 'Based on your current financial data, your finances look healthy. Your savings rate is strong, but keeping your shopping and food expenses under control could help you improve further.'
  }

  function sendMessage(message = input) {
    if (!message.trim()) {
      return
    }

    const userMessage = {
      id: Date.now(),
      sender: 'user',
      text: message
    }

    setMessages(current => [
      ...current,
      userMessage
    ])

    setInput('')

    setTimeout(() => {
      const aiMessage = {
        id: Date.now() + 1,
        sender: 'ai',
        text: getReply(message)
      }

      setMessages(current => [
        ...current,
        aiMessage
      ])
    }, 800)
  }

  return (
    <div className="advisor-page">
      <div className="advisor-header">
        <div>
          <h1>AI Financial Advisor</h1>
          <p>Get personalized insights based on your financial activity.</p>
        </div>

        <div className="ai-status">
          <span></span>
          AI Online
        </div>
      </div>

      <div className="advisor-layout">
        <div className="advisor-chat">
          <div className="chat-header">
            <div className="advisor-avatar">
              ✦
            </div>

            <div>
              <strong>FinTrack AI</strong>
              <span>Your personal financial assistant</span>
            </div>
          </div>

          <div className="chat-messages">
            {messages.map(message => (
              <div
                className={
                  message.sender === 'user'
                    ? 'message user-message'
                    : 'message ai-message'
                }
                key={message.id}
              >
                {message.sender === 'ai' && (
                  <div className="message-avatar">
                    ✦
                  </div>
                )}

                <div className="message-content">
                  {message.text}
                </div>
              </div>
            ))}
          </div>

          <div className="chat-suggestions">
            {suggestions.map(suggestion => (
              <button
                key={suggestion}
                onClick={() => sendMessage(suggestion)}
              >
                {suggestion}
              </button>
            ))}
          </div>

          <div className="chat-input-area">
            <input
              type="text"
              placeholder="Ask about your finances..."
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  sendMessage()
                }
              }}
            />

            <button onClick={() => sendMessage()}>
              ↑
            </button>
          </div>
        </div>

        <div className="advisor-sidebar">
          <div className="advisor-stat-card">
            <span>Financial Health</span>

            <strong>82</strong>

            <small>/100 Excellent</small>
          </div>

          <div className="advisor-context-card">
            <h3>Your Financial Snapshot</h3>

            <div>
              <span>Monthly Income</span>
              <strong>₹65,000</strong>
            </div>

            <div>
              <span>Monthly Spending</span>
              <strong>₹28,450</strong>
            </div>

            <div>
              <span>Savings Rate</span>
              <strong>56.2%</strong>
            </div>

            <div>
              <span>Budget Adherence</span>
              <strong>91%</strong>
            </div>
          </div>

          <div className="advisor-tip">
            <span>💡</span>

            <div>
              <strong>AI Recommendation</strong>

              <p>
                Try reducing shopping expenses by 10% this month.
                You could save approximately ₹720 more.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Advisor