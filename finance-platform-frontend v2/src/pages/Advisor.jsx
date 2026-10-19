import { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Send,
  User,
  TrendingUp,
  ShieldCheck,
  PieChart,
  Lightbulb,
  ArrowRight,
} from 'lucide-react';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';

export default function Advisor() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const messagesEndRef = useRef(null);

  const promptSuggestions = [
    'Where am I spending the most money?',
    'How can I increase my monthly savings rate?',
    'Am I on track with my active budgets?',
    'What is my overall Financial Health Score?',
  ];

  async function loadHistory() {
    try {
      setInitialLoading(true);
      const history = await api.getAdvisorHistory(user?.id || 1);
      if (history && history.length > 0) {
        setMessages(
          history.map((m) => ({
            id: m.id,
            role: m.role,
            text: m.message,
            created_at: m.created_at,
          }))
        );
      } else {
        setMessages([
          {
            id: 'init-1',
            role: 'assistant',
            text: `Hello ${user?.name ? user.name.split(' ')[0] : 'Ajitesh'}! I am your AI Financial Advisor. I have real-time visibility into your accounts, recent transactions, and category budgets. Ask me anything to help optimize your finances.`,
            created_at: new Date().toISOString(),
          },
        ]);
      }
    } catch (err) {
      console.warn('Failed to load advisor history:', err);
    } finally {
      setInitialLoading(false);
    }
  }

  useEffect(() => {
    loadHistory();
  }, [user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  async function handleSend(promptText = input) {
    const textToSend = promptText.trim();
    if (!textToSend || loading) return;

    const tempUserMsg = {
      id: `temp-${Date.now()}`,
      role: 'user',
      text: textToSend,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, tempUserMsg]);
    setInput('');
    setLoading(true);

    try {
      const response = await api.sendAdvisorMessage(user?.id || 1, textToSend);
      const assistantMsg = {
        id: response.id || `ai-${Date.now()}`,
        role: 'assistant',
        text: response.reply,
        created_at: response.timestamp || new Date().toISOString(),
        metrics: response.metrics,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      console.error('Advisor error:', err);
      const errorMsg = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        text: 'I apologize, but I encountered an issue accessing your financial records. Please ensure the backend is connected.',
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Layout
      pageTitle="AI Financial Intelligence"
      pageSubtitle="Autonomous financial advisory grounded in your verified database records."
    >
      <div className="advisor-container-grid">
        {/* Left Column: Chat Conversation */}
        <div className="card advisor-chat-card">
          <div className="advisor-chat-header">
            <div className="advisor-agent-info">
              <div className="advisor-agent-avatar">
                <Sparkles size={18} />
              </div>
              <div>
                <strong>FinTrack Financial Advisor</strong>
                <span>Context: Active Ledger Analysis • PostgreSQL Grounded</span>
              </div>
            </div>
            <div className="advisor-live-badge">
              <span className="live-dot" />
              <span>Online</span>
            </div>
          </div>

          {/* Messages Area */}
          <div className="advisor-messages-box">
            {initialLoading ? (
              <div className="text-center py-8">
                <div className="loading-spinner-row">
                  <div className="spinner" />
                  <span>Loading advisory history...</span>
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`chat-bubble-wrapper ${isUser ? 'user' : 'assistant'}`}
                  >
                    <div className="chat-avatar">
                      {isUser ? <User size={15} /> : <Sparkles size={15} />}
                    </div>
                    <div className="chat-bubble">
                      <div className="bubble-text">{msg.text}</div>
                      <span className="bubble-time">
                        {msg.created_at
                          ? new Date(msg.created_at).toLocaleTimeString('en-IN', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : 'Just now'}
                      </span>
                    </div>
                  </div>
                );
              })
            )}

            {loading && (
              <div className="chat-bubble-wrapper assistant">
                <div className="chat-avatar">
                  <Sparkles size={15} />
                </div>
                <div className="chat-bubble typing-bubble">
                  <div className="typing-dot" />
                  <div className="typing-dot" />
                  <div className="typing-dot" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompt Chips */}
          <div className="prompt-chips-tray">
            {promptSuggestions.map((suggestion, idx) => (
              <button
                key={idx}
                className="prompt-chip-btn"
                onClick={() => handleSend(suggestion)}
                disabled={loading}
              >
                <span>{suggestion}</span>
                <ArrowRight size={13} />
              </button>
            ))}
          </div>

          {/* Chat Input Bar */}
          <form
            className="advisor-input-form"
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
          >
            <input
              type="text"
              placeholder="Ask about spending trends, budget limits, savings strategies..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
            />
            <button
              type="submit"
              className="btn btn-primary send-chat-btn"
              disabled={!input.trim() || loading}
            >
              <Send size={16} />
            </button>
          </form>
        </div>

        {/* Right Column: Advisory Capability & Context Panel */}
        <div className="advisor-context-sidebar">
          <div className="card">
            <div className="card-header">
              <div>
                <h3>Diagnostic Snapshot</h3>
                <p>Live metrics referenced by AI</p>
              </div>
            </div>

            <div className="advisor-metrics-list">
              <div className="advisor-metric-item">
                <div className="adv-icon primary">
                  <TrendingUp size={16} />
                </div>
                <div>
                  <span className="adv-label">Savings Ratio</span>
                  <strong>43.5% (High Tier)</strong>
                </div>
              </div>

              <div className="advisor-metric-item">
                <div className="adv-icon success">
                  <ShieldCheck size={16} />
                </div>
                <div>
                  <span className="adv-label">Health Score</span>
                  <strong>82 / 100 (Optimal)</strong>
                </div>
              </div>

              <div className="advisor-metric-item">
                <div className="adv-icon warning">
                  <PieChart size={16} />
                </div>
                <div>
                  <span className="adv-label">Budget Adherence</span>
                  <strong>91% Compliance</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="card mt-4">
            <div className="card-header">
              <div>
                <h3>Advisory Capabilities</h3>
                <p>What this AI can calculate for you</p>
              </div>
            </div>

            <ul className="advisor-feature-list">
              <li>
                <Lightbulb size={15} className="text-primary" />
                <span>Identifies spending spikes across all transaction categories.</span>
              </li>
              <li>
                <Lightbulb size={15} className="text-primary" />
                <span>Calculates personalized target savings rates based on inflow.</span>
              </li>
              <li>
                <Lightbulb size={15} className="text-primary" />
                <span>Recommends adjustments when a budget limit approaches 80%.</span>
              </li>
              <li>
                <Lightbulb size={15} className="text-primary" />
                <span>Forecasts target milestone completion for active savings goals.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </Layout>
  );
}