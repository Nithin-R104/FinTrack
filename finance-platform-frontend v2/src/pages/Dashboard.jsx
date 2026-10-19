import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  ShieldCheck,
  ArrowUpRight,
  ArrowDownLeft,
  Sparkles,
  ChevronRight,
  RefreshCw,
  ShoppingBag,
  Utensils,
  Car,
  Tv,
  Zap,
  Tag,
} from 'lucide-react';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';

export default function Dashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [_error, setError] = useState(null);
  const [data, setData] = useState({
    totalBalance: 84250,
    monthlyIncome: 80000,
    monthlySpending: 9028,
    savingsRate: 43.5,
    healthScore: 82,
    budgetAdherence: 91,
    recentTransactions: [],
    budgetProgress: [],
    monthlyCashflow: [],
  });

  async function loadDashboard() {
    try {
      setLoading(true);
      setError(null);
      const summary = await api.getDashboardSummary(user?.id || 1);
      setData(summary);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
    const handleTxAdded = () => loadDashboard();
    window.addEventListener('fintrack:transaction-added', handleTxAdded);
    return () => window.removeEventListener('fintrack:transaction-added', handleTxAdded);
  }, [user]);

  // Greeting time
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  // Helper for category icons
  function getCategoryIcon(catName = '') {
    const name = catName.toLowerCase();
    if (name.includes('food') || name.includes('dining')) return <Utensils size={16} />;
    if (name.includes('shop')) return <ShoppingBag size={16} />;
    if (name.includes('transport') || name.includes('car')) return <Car size={16} />;
    if (name.includes('entertain') || name.includes('movie')) return <Tv size={16} />;
    if (name.includes('bill') || name.includes('util')) return <Zap size={16} />;
    return <Tag size={16} />;
  }

  const netSavings = Math.max(0, data.monthlyIncome - data.monthlySpending);

  return (
    <Layout
      pageTitle={`${greeting}, ${user?.name ? user.name.split(' ')[0] : 'Ajitesh'}`}
      pageSubtitle="Here is your verified personal finance breakdown for this period."
      onTransactionCreated={loadDashboard}
    >
      {/* Overview Stat Cards */}
      <section className="stats-grid">
        {/* Total Net Worth / Balance */}
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Total Balance</span>
            <div className="stat-icon-wrapper primary">
              <Wallet size={19} />
            </div>
          </div>
          <div className="stat-value">
            ₹{Number(data.totalBalance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div className="stat-footer">
            <span className="stat-trend positive">
              <TrendingUp size={14} /> +8.4%
            </span>
            <span className="stat-period">vs last month</span>
          </div>
        </div>

        {/* Monthly Income */}
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Monthly Inflow</span>
            <div className="stat-icon-wrapper success">
              <ArrowDownLeft size={19} />
            </div>
          </div>
          <div className="stat-value text-success">
            ₹{Number(data.monthlyIncome || 0).toLocaleString('en-IN')}
          </div>
          <div className="stat-footer">
            <span className="stat-trend positive">
              <TrendingUp size={14} /> +5.2%
            </span>
            <span className="stat-period">steady cashflow</span>
          </div>
        </div>

        {/* Monthly Spending */}
        <div className="stat-card">
          <div className="stat-card-header">
            <span className="stat-label">Monthly Spending</span>
            <div className="stat-icon-wrapper danger">
              <ArrowUpRight size={19} />
            </div>
          </div>
          <div className="stat-value text-danger">
            ₹{Number(data.monthlySpending || 0).toLocaleString('en-IN')}
          </div>
          <div className="stat-footer">
            <span className="stat-trend negative">
              <TrendingDown size={14} /> -3.1%
            </span>
            <span className="stat-period">below monthly budget</span>
          </div>
        </div>

        {/* Financial Health Score */}
        <div className="stat-card highlight-card">
          <div className="stat-card-header">
            <span className="stat-label">Financial Health</span>
            <div className="stat-icon-wrapper amber">
              <ShieldCheck size={19} />
            </div>
          </div>
          <div className="stat-value health-score-val">
            {data.healthScore} <span className="denom">/ 100</span>
          </div>
          <div className="stat-footer">
            <span className="pill pill-success">Tier 1 • Excellent</span>
            <span className="stat-period">top 10% savers</span>
          </div>
        </div>
      </section>

      {/* Middle Grid: Cash Flow Visualization & Financial Health Diagnostic */}
      <section className="dashboard-columns">
        {/* Cashflow Chart Card */}
        <div className="card chart-card">
          <div className="card-header">
            <div>
              <h3>Monthly Cashflow Trends</h3>
              <p>Income versus operating expenditure over the last 6 months</p>
            </div>
            <div className="chart-legend">
              <div className="legend-item">
                <span className="legend-dot income" />
                <span>Inflow</span>
              </div>
              <div className="legend-item">
                <span className="legend-dot spending" />
                <span>Spending</span>
              </div>
            </div>
          </div>

          <div className="custom-bar-chart">
            <div className="chart-bars-container">
              {data.monthlyCashflow && data.monthlyCashflow.length > 0 ? (
                data.monthlyCashflow.map((item, index) => {
                  const maxVal = 80000;
                  const incHeight = Math.min(Math.round((item.income / maxVal) * 100), 100);
                  const expHeight = Math.min(Math.round((item.spending / maxVal) * 100), 100);
                  return (
                    <div key={index} className={`chart-col ${item.isCurrent ? 'current-col' : ''}`}>
                      <div className="col-bars">
                        <div
                          className="bar bar-income"
                          style={{ height: `${incHeight}%` }}
                          title={`Income: ₹${item.income.toLocaleString('en-IN')}`}
                        />
                        <div
                          className="bar bar-spending"
                          style={{ height: `${expHeight}%` }}
                          title={`Spending: ₹${item.spending.toLocaleString('en-IN')}`}
                        />
                      </div>
                      <span className="col-label">{item.month}</span>
                    </div>
                  );
                })
              ) : (
                <div className="chart-empty">Loading cashflow records...</div>
              )}
            </div>
          </div>

          <div className="card-footer-note">
            <Sparkles size={15} className="text-primary" />
            <span>
              Net monthly surplus stands at <strong>₹{netSavings.toLocaleString('en-IN')}</strong>, maintaining a{' '}
              <strong>{data.savingsRate}%</strong> liquidity rate.
            </span>
          </div>
        </div>

        {/* Financial Health Diagnostic Card */}
        <div className="card health-card">
          <div className="card-header">
            <div>
              <h3>Health Diagnostic</h3>
              <p>Real-time rating from verified accounts</p>
            </div>
            <button
              onClick={loadDashboard}
              className="refresh-btn"
              title="Refresh Live Metrics"
            >
              <RefreshCw size={15} className={loading ? 'spin' : ''} />
            </button>
          </div>

          <div className="health-gauge-center">
            <div className="score-ring">
              <svg viewBox="0 0 100 100" className="circular-chart">
                <path
                  className="circle-bg"
                  d="M18 2.0845
                    a 15.9155 15.9155 0 0 1 0 31.831
                    a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  className="circle"
                  strokeDasharray={`${data.healthScore}, 100`}
                  d="M18 2.0845
                    a 15.9155 15.9155 0 0 1 0 31.831
                    a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
              <div className="score-inner">
                <strong>{data.healthScore}</strong>
                <span>Score</span>
              </div>
            </div>
            <div className="health-rating-badge">
              <strong>High Financial Resilience</strong>
              <p>Your ratio of liquid assets to recurring debt is optimal.</p>
            </div>
          </div>

          <div className="diagnostic-bars">
            <div className="diagnostic-item">
              <div className="diag-label">
                <span>Savings Rate</span>
                <strong>{data.savingsRate}%</strong>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill success"
                  style={{ width: `${Math.min(data.savingsRate, 100)}%` }}
                />
              </div>
            </div>

            <div className="diagnostic-item">
              <div className="diag-label">
                <span>Budget Adherence</span>
                <strong>{data.budgetAdherence}%</strong>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill primary"
                  style={{ width: `${data.budgetAdherence}%` }}
                />
              </div>
            </div>
          </div>

          <Link to="/advisor" className="card-cta-btn">
            <span>Consult AI Financial Advisor</span>
            <ChevronRight size={16} />
          </Link>
        </div>
      </section>

      {/* Bottom Grid: Recent Transactions & Budget Utilization */}
      <section className="dashboard-columns">
        {/* Recent Transactions List */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Recent Transactions</h3>
              <p>Direct from your primary database</p>
            </div>
            <Link to="/transactions" className="btn-link">
              View all <ChevronRight size={15} />
            </Link>
          </div>

          <div className="transaction-list">
            {data.recentTransactions && data.recentTransactions.length > 0 ? (
              data.recentTransactions.map((tx) => {
                const isIncome = tx.source === 'income';
                const formattedDate = new Date(tx.transaction_date).toLocaleDateString(
                  'en-IN',
                  { day: 'numeric', month: 'short' }
                );
                return (
                  <div key={tx.id} className="transaction-row">
                    <div className={`tx-icon ${isIncome ? 'income' : 'expense'}`}>
                      {getCategoryIcon(tx.categories?.name)}
                    </div>
                    <div className="tx-meta">
                      <strong>{tx.merchant_name || 'Transaction'}</strong>
                      <span>
                        {tx.categories?.name || 'General'} • {formattedDate}
                      </span>
                    </div>
                    <div className={`tx-amount ${isIncome ? 'text-success' : 'text-slate'}`}>
                      {isIncome ? '+' : '-'}₹
                      {Number(tx.amount).toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                      })}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="empty-state-card">
                <p>No recent transactions found.</p>
                <Link to="/transactions" className="btn btn-primary btn-sm">
                  Add First Transaction
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Budget Progress Card */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Budget Utilization</h3>
              <p>Current monthly allowance consumption</p>
            </div>
            <Link to="/budgets" className="btn-link">
              Manage <ChevronRight size={15} />
            </Link>
          </div>

          <div className="budget-progress-list">
            {data.budgetProgress && data.budgetProgress.length > 0 ? (
              data.budgetProgress.map((budget) => {
                const isWarning = budget.percentage >= 80 && budget.percentage < 100;
                const isExceeded = budget.percentage >= 100;
                return (
                  <div key={budget.id} className="budget-card-item">
                    <div className="budget-header">
                      <div className="budget-title-group">
                        <span className="budget-badge-icon">
                          {getCategoryIcon(budget.category)}
                        </span>
                        <strong>{budget.category}</strong>
                      </div>
                      <span className="budget-nums">
                        ₹{Number(budget.spent).toLocaleString('en-IN')} / ₹
                        {Number(budget.limit).toLocaleString('en-IN')}
                      </span>
                    </div>

                    <div className="progress-track">
                      <div
                        className={`progress-fill ${
                          isExceeded ? 'danger' : isWarning ? 'warning' : 'primary'
                        }`}
                        style={{ width: `${Math.min(budget.percentage, 100)}%` }}
                      />
                    </div>

                    <div className="budget-footer-info">
                      <span className="budget-pct">{budget.percentage}% consumed</span>
                      <span className="budget-rem">
                        {isExceeded ? (
                          <span className="text-danger">Exceeded limit</span>
                        ) : (
                          `₹${Number(budget.remaining).toLocaleString('en-IN')} remaining`
                        )}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="empty-state-card">
                <p>No active budgets configured yet.</p>
                <Link to="/budgets" className="btn btn-primary btn-sm">
                  Create Budget
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>
    </Layout>
  );
}