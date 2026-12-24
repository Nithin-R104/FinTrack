import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

function NetWorthPreviewChart() {
  return (
    <svg viewBox="0 0 460 150" className="ft-chart-svg" role="img" aria-label="Sample net worth trend">
      <defs>
        <linearGradient id="ftSignupArea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#175c3e" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#175c3e" stopOpacity="0.01" />
        </linearGradient>
      </defs>
      <line x1="0" y1="18" x2="460" y2="18" stroke="#e4e4dc" strokeWidth="1" />
      <line x1="0" y1="50" x2="460" y2="50" stroke="#e4e4dc" strokeWidth="1" />
      <line x1="0" y1="82" x2="460" y2="82" stroke="#e4e4dc" strokeWidth="1" />
      <line x1="0" y1="114" x2="460" y2="114" stroke="#e4e4dc" strokeWidth="1" />
      <path
        d="M0,104 C35,102 52,88 86,92 C122,96 146,66 184,72 C222,78 248,54 286,58 C320,62 338,76 364,58 C392,40 416,38 452,18 L452,114 L0,114 Z"
        fill="url(#ftSignupArea)"
      />
      <path
        d="M0,104 C35,102 52,88 86,92 C122,96 146,66 184,72 C222,78 248,54 286,58 C320,62 338,76 364,58 C392,40 416,38 452,18"
        fill="none"
        stroke="#175c3e"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <line x1="452" y1="18" x2="452" y2="114" stroke="#b5b9b0" strokeWidth="1" strokeDasharray="3 3" />
      <circle cx="452" cy="18" r="3.5" fill="#175c3e" />
      <text x="0" y="138" fill="#6b7068" fontSize="10.5">May</text>
      <text x="90" y="138" fill="#6b7068" fontSize="10.5">Jun</text>
      <text x="180" y="138" fill="#6b7068" fontSize="10.5">Jul</text>
      <text x="270" y="138" fill="#6b7068" fontSize="10.5">Aug</text>
      <text x="360" y="138" fill="#6b7068" fontSize="10.5">Sep</text>
      <text x="440" y="138" fill="#175c3e" fontSize="10.5" fontWeight="600">Oct</text>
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
    <div className="ft-auth-page">
      <header className="ft-topbar">
        <div className="ft-topbar-inner">
          <Link to="/login" className="ft-brand">
            <span className="ft-brand-mark" aria-hidden="true">₹</span>
            <span className="ft-brand-text">FinTrack</span>
          </Link>
          <div className="ft-topbar-right">
            <span className="ft-workspace-label" style={{ letterSpacing: '0.08em', fontSize: '10.5px', fontWeight: 600 }}>
              PERSONAL FINANCE
            </span>
            <Link to="/login" className="ft-logout-link">
              Log in ↗
            </Link>
          </div>
        </div>
      </header>

      <main className="ft-auth-body">
        <div className="ft-auth-grid">
          <section className="ft-auth-left">
            <span className="ft-micro-label">PERSONAL FINANCE</span>
            <h1 className="ft-auth-headline">
              Know where your
              <br />
              money goes.
            </h1>
            <p style={{ margin: '0 0 22px', color: 'var(--ft-muted)', fontSize: '14px' }}>
              See what you spend, set a budget, and save for what matters.
            </p>
            <hr className="ft-rule-strong" style={{ margin: '0 0 20px' }} />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <div>
                <span className="ft-micro-label">TOTAL NET WORTH</span>
                <div style={{ fontSize: '34px', fontWeight: 500, letterSpacing: '-0.03em', margin: '6px 0 14px' }}>
                  ₹2,14,850
                </div>
              </div>
              <span className="ft-micro-muted">ILLUSTRATIVE DATA</span>
            </div>

            <NetWorthPreviewChart />

            <hr className="ft-rule" style={{ margin: '14px 0 12px' }} />
            <div className="ft-micro-muted" style={{ fontSize: '10px', letterSpacing: '0.09em' }}>
              TRACK SPENDING &nbsp;/&nbsp; SET BUDGETS &nbsp;/&nbsp; SAVE TOWARDS GOALS
            </div>
          </section>

          <section className="ft-auth-right">
            <span className="ft-micro-label">GET STARTED</span>
            <h2 className="ft-auth-form-title">Create your account</h2>
            <p style={{ margin: '0 0 18px', color: 'var(--ft-muted)', fontSize: '13.5px' }}>
              Start tracking your finances with FinTrack.
            </p>
            <hr className="ft-rule-strong" style={{ margin: '0 0 4px' }} />

            <form onSubmit={handleSignup} className="ft-auth-form">
              <div className="ft-field">
                <label htmlFor="signup-name">Full name</label>
                <input
                  id="signup-name"
                  type="text"
                  className="ft-input"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="ft-field">
                <label htmlFor="signup-email">Email address</label>
                <input
                  id="signup-email"
                  type="email"
                  className="ft-input"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="ft-field">
                <label htmlFor="signup-password">Password</label>
                <input
                  id="signup-password"
                  type="password"
                  className="ft-input"
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <div className="ft-field">
                <label htmlFor="signup-confirm">Confirm password</label>
                <input
                  id="signup-confirm"
                  type="password"
                  className="ft-input"
                  placeholder="Enter your password again"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>

              {error && (
                <p role="alert" className="ft-error" style={{ margin: 0 }}>
                  {error}
                </p>
              )}

              <button type="submit" className="ft-btn" disabled={loading}>
                {loading ? 'Creating account...' : 'Create account →'}
              </button>
            </form>

            <div style={{ marginTop: '18px', fontSize: '12.5px', color: 'var(--ft-muted)' }}>
              Already have an account?{' '}
              <Link to="/login" className="ft-link-action">
                Log in
              </Link>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}

export default Signup
