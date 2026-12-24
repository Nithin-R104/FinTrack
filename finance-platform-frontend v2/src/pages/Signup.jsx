import '../App.css'
import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

function AuthPreviewChart() {
  return (
    <svg
      viewBox="0 0 420 110"
      className="editorial-auth-chart"
      role="img"
      aria-label="Sample balance trend"
    >
      <defs>
        <linearGradient id="ftSignupArea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#166534" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#166534" stopOpacity="0.01" />
        </linearGradient>
      </defs>
      <line x1="0" y1="95" x2="420" y2="95" stroke="#e4e2dc" strokeWidth="1" />
      <path
        d="M0,86 C40,82 65,70 105,74 C145,78 175,54 215,58 C255,62 285,38 330,40 C370,42 395,22 420,16 L420,95 L0,95 Z"
        fill="url(#ftSignupArea)"
      />
      <path
        d="M0,86 C40,82 65,70 105,74 C145,78 175,54 215,58 C255,62 285,38 330,40 C370,42 395,22 420,16"
        fill="none"
        stroke="#166534"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  )
}

function Signup() {
  const navigate = useNavigate()
  const { signup } = useAuth()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSignup(e) {
    e.preventDefault()
    setError('')

    if (!name || !email || !password || !confirmPassword) {
      setError('Please fill all fields')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    setLoading(true)
    try {
      await signup(name, email, password)
      navigate('/dashboard')
    } catch (requestError) {
      setError(requestError.message || 'Failed to create account')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="editorial-auth-page">
      <div className="editorial-auth-shell">
        <div className="editorial-auth-brand">
          <span className="editorial-brand-mark" aria-hidden="true">₹</span>
          <span className="editorial-brand-name">FinTrack</span>
        </div>

        <div className="editorial-auth-grid">
          <section className="editorial-auth-pitch">
            <h1 className="editorial-auth-headline">
              Know where your
              <br />
              money goes.
            </h1>
            <p className="editorial-auth-sub">
              Track accounts, budgets, savings goals, and AI-guided insights in
              one calm personal ledger.
            </p>

            <div className="editorial-auth-metric">
              <span className="editorial-micro-label">NET BALANCE</span>
              <div className="editorial-auth-amount">₹2,14,850</div>
              <AuthPreviewChart />
            </div>

            <div className="editorial-auth-points">
              <span>Double-entry ledger</span>
              <span>·</span>
              <span>Category budgets</span>
              <span>·</span>
              <span>AI advisor</span>
            </div>
          </section>

          <section className="editorial-auth-form-col">
            <div className="editorial-auth-form-wrap">
              <h2>Create your account</h2>
              <p className="editorial-auth-form-sub">
                Start managing your personal finances in seconds.
              </p>

              <form onSubmit={handleSignup} className="editorial-form">
                <div className="editorial-field">
                  <label htmlFor="signup-name">Full name</label>
                  <input
                    id="signup-name"
                    type="text"
                    placeholder="Aditya Rajesh"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                <div className="editorial-field">
                  <label htmlFor="signup-email">Email address</label>
                  <input
                    id="signup-email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div className="editorial-field">
                  <label htmlFor="signup-password">Password</label>
                  <input
                    id="signup-password"
                    type="password"
                    placeholder="Create a password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>

                <div className="editorial-field">
                  <label htmlFor="signup-confirm">Confirm password</label>
                  <input
                    id="signup-confirm"
                    type="password"
                    placeholder="Confirm your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>

                {error && (
                  <p role="alert" className="editorial-form-error">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  className="editorial-primary-btn"
                  disabled={loading}
                >
                  {loading ? 'Creating account...' : 'Create account'}
                </button>
              </form>

              <div className="editorial-auth-footer">
                <span>Already have an account?</span>
                <Link to="/login">Sign in</Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

export default Signup
