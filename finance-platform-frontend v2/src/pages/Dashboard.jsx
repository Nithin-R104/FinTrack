import { Link, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { apiRequest } from '../api'
import { useAuth } from '../context/AuthContext'

function formatCurrency(value) {
  return `₹${Math.abs(Number(value || 0)).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
}

function formatDateLong(value) {
  if (!value) return '—'
  const [year, month, day] = String(value).slice(0, 10).split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function buildAreaChartPath(points, width, topY, bottomY) {
  if (!points.length) return { line: '', area: '', coords: [] }
  const values = points.map((p) => p.value)
  const minVal = Math.min(...values, 0)
  const maxVal = Math.max(...values, 1)
  const span = Math.max(1, maxVal - minVal)
  const stepX = points.length > 1 ? width / (points.length - 1) : width

  const coords = points.map((p, i) => {
    const x = i * stepX
    const norm = (p.value - minVal) / span
    const y = bottomY - norm * (bottomY - topY)
    return { x, y, label: p.label }
  })

  if (coords.length === 1) {
    const { x, y } = coords[0]
    return {
      line: `M0,${y} L${width},${y}`,
      area: `M0,${y} L${width},${y} L${width},${bottomY} L0,${bottomY} Z`,
      coords,
    }
  }

  let line = `M${coords[0].x.toFixed(1)},${coords[0].y.toFixed(1)}`
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i]
    const p1 = coords[i + 1]
    const cx = ((p0.x + p1.x) / 2).toFixed(1)
    line += ` C${cx},${p0.y.toFixed(1)} ${cx},${p1.y.toFixed(1)} ${p1.x.toFixed(1)},${p1.y.toFixed(1)}`
  }
  const last = coords[coords.length - 1]
  const area = `${line} L${last.x.toFixed(1)},${bottomY} L${coords[0].x.toFixed(1)},${bottomY} Z`
  return { line, area, coords }
}

function Dashboard() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [transactions, setTransactions] = useState([])
  const [accounts, setAccounts] = useState([])
  const [healthData, setHealthData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!localStorage.getItem('token') || !user) {
      navigate('/login', { replace: true })
      return
    }

    Promise.all([
      apiRequest('/transactions').catch((err) => {
        setError(err.message)
        return []
      }),
      apiRequest('/accounts').catch(() => []),
      apiRequest('/financial-health').catch(() => null),
    ])
      .then(([storedTransactions, storedAccounts, storedHealth]) => {
        setTransactions(storedTransactions || [])
        setAccounts(storedAccounts || [])
        setHealthData(storedHealth)
      })
      .finally(() => setLoading(false))
  }, [navigate, user])

  const now = new Date()
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const monthLabel = now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
  const monthShort = now.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })

  const monthlyTransactions = transactions.filter((t) =>
    String(t.transaction_date).startsWith(monthKey)
  )

  const totalIncome = monthlyTransactions
    .filter((t) => Number(t.amount) > 0)
    .reduce((sum, t) => sum + Number(t.amount), 0)

  const monthlySpending = monthlyTransactions
    .filter((t) => Number(t.amount) < 0)
    .reduce((sum, t) => sum + Math.abs(Number(t.amount)), 0)

  const netFlow = totalIncome - monthlySpending
  const savingsRate = totalIncome > 0 ? ((netFlow / totalIncome) * 100).toFixed(1) : '0.0'

  const expenseCategoryCount = new Set(
    monthlyTransactions
      .filter((t) => Number(t.amount) < 0)
      .map((t) => t.categories?.name || 'Uncategorized')
  ).size

  const totalNetWorth =
    accounts.length > 0
      ? accounts.reduce((sum, a) => sum + Number(a.balance || 0), 0)
      : netFlow

  // Build 6-month cumulative balance / net flow trend
  const sixMonths = Array.from({ length: 6 }, (_, index) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const monthNet = transactions
      .filter((t) => String(t.transaction_date).startsWith(key))
      .reduce((sum, t) => sum + Number(t.amount), 0)
    return {
      key,
      label: d.toLocaleDateString('en-IN', { month: 'short' }),
      monthNet,
    }
  })

  let running = 0
  const chartPoints = sixMonths.map((m) => {
    running += m.monthNet
    return { label: m.label, value: running }
  })

  const { line, area, coords } = buildAreaChartPath(chartPoints, 640, 22, 165)
  const lastCoord = coords[coords.length - 1]
  const scoreValue = healthData ? Number(healthData.score) : 0
  const recentEntries = transactions.slice(0, 5)
  const accountMap = Object.fromEntries(accounts.map((a) => [a.id, a.account_name]))

  return (
    <div>
      <header className="ft-page-head">
        <div>
          <h1>Dashboard</h1>
          <p>Your balances, cash flow, and spending in one place.</p>
        </div>
        <div className="ft-head-right">
          <span className="ft-btn-outline" style={{ cursor: 'default' }}>
            {monthShort}
          </span>
        </div>
      </header>

      {error && <p role="alert" className="ft-error">{error}</p>}

      <section className="ft-split">
        <div className="ft-split-left">
          <span className="ft-micro-label">TOTAL NET WORTH</span>
          <div className="ft-hero-amount">
            {totalNetWorth < 0 ? `-${formatCurrency(totalNetWorth)}` : formatCurrency(totalNetWorth)}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '8px', fontSize: '11.5px', color: 'var(--ft-muted)' }}>
            <span>
              <span style={{ color: 'var(--ft-green)', fontWeight: 700 }}>—</span> Net trend · {sixMonths[0].label}–{sixMonths[5].label} {now.getFullYear()}
            </span>
          </div>

          <svg viewBox="0 0 656 196" className="ft-chart-svg" role="img" aria-label="6-month net balance trend">
            <defs>
              <linearGradient id="ftDashArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#175c3e" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#175c3e" stopOpacity="0.01" />
              </linearGradient>
            </defs>
            <line x1="0" y1="22" x2="640" y2="22" stroke="#e4e4dc" strokeWidth="1" />
            <line x1="0" y1="70" x2="640" y2="70" stroke="#e4e4dc" strokeWidth="1" />
            <line x1="0" y1="118" x2="640" y2="118" stroke="#e4e4dc" strokeWidth="1" />
            <line x1="0" y1="165" x2="640" y2="165" stroke="#e4e4dc" strokeWidth="1" />
            {area && <path d={area} fill="url(#ftDashArea)" />}
            {line && (
              <path
                d={line}
                fill="none"
                stroke="#175c3e"
                strokeWidth="2"
                strokeLinecap="round"
              />
            )}
            {lastCoord && (
              <>
                <line
                  x1={lastCoord.x}
                  y1={lastCoord.y}
                  x2={lastCoord.x}
                  y2={165}
                  stroke="#b5b9b0"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <circle cx={lastCoord.x} cy={lastCoord.y} r="4" fill="#175c3e" />
              </>
            )}
            {coords.map((c, idx) => (
              <text
                key={c.label + idx}
                x={idx === coords.length - 1 ? c.x - 16 : c.x}
                y={188}
                fill={idx === coords.length - 1 ? '#175c3e' : '#6b7068'}
                fontSize="11"
                fontWeight={idx === coords.length - 1 ? '600' : '400'}
              >
                {c.label}
              </text>
            ))}
          </svg>
        </div>

        <div className="ft-split-right">
          <div className="ft-micro-label" style={{ paddingBottom: '12px', borderBottom: '1px solid var(--ft-rule-soft)' }}>
            {monthLabel.toUpperCase()} / CASH FLOW
          </div>

          <div className="ft-cashflow-row">
            <div>
              <div className="ft-cashflow-title">Monthly income</div>
              <div className="ft-cashflow-sub">{monthLabel} deposits</div>
            </div>
            <div className="ft-cashflow-val green">{formatCurrency(totalIncome)}</div>
          </div>

          <div className="ft-cashflow-row">
            <div>
              <div className="ft-cashflow-title">Monthly expenses</div>
              <div className="ft-cashflow-sub">
                Across {expenseCategoryCount} {expenseCategoryCount === 1 ? 'category' : 'categories'}
              </div>
            </div>
            <div className="ft-cashflow-val">{formatCurrency(monthlySpending)}</div>
          </div>

          <div className="ft-cashflow-row">
            <div>
              <div className="ft-cashflow-title">Net cash flow</div>
              <div className="ft-cashflow-sub">{savingsRate}% savings rate</div>
            </div>
            <div className={netFlow >= 0 ? 'ft-cashflow-val green' : 'ft-cashflow-val'}>
              {netFlow >= 0 ? `+${formatCurrency(netFlow)}` : `-${formatCurrency(netFlow)}`}
            </div>
          </div>

          <div className="ft-health-block">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span className="ft-micro-muted">FINANCIAL HEALTH</span>
              <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--ft-green)' }}>
                {healthData?.statusLabel || 'Calculating'}
              </span>
            </div>
            <div className="ft-health-score-line">
              <span className="ft-health-num">{healthData ? scoreValue : '—'}</span>
              <span className="ft-health-denom">/ 100</span>
            </div>
            <div className="ft-progress-track">
              <div
                className="ft-progress-fill"
                style={{ width: `${Math.min(100, Math.max(0, scoreValue))}%` }}
              />
            </div>
            <p className="ft-progress-caption">
              Based on savings rate, budget adherence, and spending volatility.
            </p>
          </div>
        </div>
      </section>

      <hr className="ft-rule-strong" />

      <section>
        <div className="ft-section-head">
          <h2>Recent transactions</h2>
          <span style={{ fontSize: '12px', color: 'var(--ft-muted)' }}>{monthLabel}</span>
        </div>

        <div className="ft-table-wrap">
          <table className="ft-table">
            <thead>
              <tr>
                <th>Merchant</th>
                <th>Date</th>
                <th>Category</th>
                <th>Account</th>
                <th className="right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="ft-td-muted">Loading transactions...</td>
                </tr>
              ) : recentEntries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="ft-td-muted">
                    No transactions recorded yet. Add your first entry on the Transactions page.
                  </td>
                </tr>
              ) : (
                recentEntries.map((t) => {
                  const amt = Number(t.amount)
                  return (
                    <tr key={t.id}>
                      <td className="ft-td-primary">
                        {t.merchant_name || t.description || 'Transaction'}
                      </td>
                      <td className="ft-td-muted">{formatDateLong(t.transaction_date)}</td>
                      <td className="ft-td-muted">{t.categories?.name || 'Uncategorized'}</td>
                      <td className="ft-td-muted">
                        {accountMap[t.account_id] || 'Primary account'}
                      </td>
                      <td className={`right ${amt >= 0 ? 'ft-amt-pos' : 'ft-amt-neg'}`}>
                        {amt >= 0 ? `+${formatCurrency(amt)}` : `-${formatCurrency(amt)}`}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="ft-table-footer">
          <span>
            {recentEntries.length} most recent {recentEntries.length === 1 ? 'entry' : 'entries'}
          </span>
          <Link to="/transactions" className="ft-link-action">
            View all transactions →
          </Link>
        </div>
      </section>
    </div>
  )
}

export default Dashboard
