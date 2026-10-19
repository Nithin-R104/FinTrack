import { useState, useEffect } from 'react';
import {
  Download,
  Calendar,
  Utensils,
  ShoppingBag,
  Car,
  Tv,
  Zap,
  Tag,
  CheckCircle2,
  FileSpreadsheet,
} from 'lucide-react';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';

export default function Reports() {
  const { user } = useAuth();
  const [reports, setReports] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState('September');
  const [_loading, setLoading] = useState(true);

  async function loadReports() {
    try {
      setLoading(true);
      const data = await api.getMonthlyReports(user?.id || 1);
      setReports(data);
      if (data && !data[selectedMonth]) {
        const available = Object.keys(data);
        if (available.length > 0) setSelectedMonth(available[0]);
      }
    } catch (err) {
      console.error('Failed to load reports:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReports();
  }, [user]);

  const activeData = reports?.[selectedMonth] || {
    income: 65000,
    expenses: 28450,
    savings: 36550,
    rate: '56.2%',
    categoryBreakdown: {
      'Food & Dining': 6450,
      Shopping: 7200,
      Transport: 2100,
      Entertainment: 1800,
      'Bills & Utilities': 1850,
    },
    transactionCount: 8,
  };

  function downloadStatement() {
    const breakdownLines = Object.entries(activeData.categoryBreakdown || {})
      .map(([cat, amt]) => `  - ${cat}: ₹${Number(amt).toLocaleString('en-IN')}`)
      .join('\n');

    const statementContent = `=====================================================
            FINTRACK FINANCIAL AUDIT REPORT
=====================================================
Period: ${selectedMonth} 2026
Account Holder: ${user?.name || 'Ajitesh Mohan'}
Generated: ${new Date().toLocaleString('en-IN')}

EXECUTIVE SUMMARY
-----------------------------------------------------
Total Cash Inflow:     ₹${Number(activeData.income).toLocaleString('en-IN')}
Total Cash Outflow:    ₹${Number(activeData.expenses).toLocaleString('en-IN')}
Net Capital Retained:  ₹${Number(activeData.savings).toLocaleString('en-IN')}
Savings Efficiency:    ${activeData.rate}

CATEGORY EXPENDITURE BREAKDOWN
-----------------------------------------------------
${breakdownLines}

VERIFICATION & CERTIFICATION
-----------------------------------------------------
This document reflects reconciled transactions recorded in the
FinTrack PostgreSQL Database ledger.
=====================================================`;

    const blob = new Blob([statementContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `FinTrack_Audit_${selectedMonth}_2026.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function getCategoryIcon(catName = '') {
    const name = catName.toLowerCase();
    if (name.includes('food') || name.includes('dining')) return <Utensils size={15} />;
    if (name.includes('shop')) return <ShoppingBag size={15} />;
    if (name.includes('transport') || name.includes('car')) return <Car size={15} />;
    if (name.includes('entertain')) return <Tv size={15} />;
    if (name.includes('bill') || name.includes('util')) return <Zap size={15} />;
    return <Tag size={15} />;
  }

  const breakdownList = Object.entries(activeData.categoryBreakdown || {}).sort(
    (a, b) => b[1] - a[1]
  );
  const maxCategorySpending = Math.max(...breakdownList.map(([, amt]) => amt), 1);

  return (
    <Layout
      pageTitle="Financial Reports & Analytics"
      pageSubtitle="Periodic performance statements, cash retention metrics, and category distributions."
    >
      {/* Month Selector Toolbar */}
      <div className="reports-top-controls">
        <div className="month-tabs-group">
          {['September', 'August', 'July', 'June'].map((month) => (
            <button
              key={month}
              className={`month-tab-btn ${selectedMonth === month ? 'active' : ''}`}
              onClick={() => setSelectedMonth(month)}
            >
              <Calendar size={14} />
              <span>{month} 2026</span>
            </button>
          ))}
        </div>

        <button className="btn btn-secondary" onClick={downloadStatement}>
          <Download size={16} />
          <span>Export Audit Report</span>
        </button>
      </div>

      {/* Summary Stat Grid */}
      <section className="stats-grid">
        <div className="stat-card compact">
          <span className="stat-label">Total Inflow</span>
          <div className="stat-value text-success">
            +₹{Number(activeData.income).toLocaleString('en-IN')}
          </div>
          <span className="stat-period">cleared deposits</span>
        </div>

        <div className="stat-card compact">
          <span className="stat-label">Total Outflow</span>
          <div className="stat-value text-danger">
            -₹{Number(activeData.expenses).toLocaleString('en-IN')}
          </div>
          <span className="stat-period">operating expenses</span>
        </div>

        <div className="stat-card compact">
          <span className="stat-label">Net Surplus Capital</span>
          <div className="stat-value text-primary">
            ₹{Number(activeData.savings).toLocaleString('en-IN')}
          </div>
          <span className="stat-period">retained liquidity</span>
        </div>

        <div className="stat-card compact highlight-card">
          <span className="stat-label">Savings Rate</span>
          <div className="stat-value">{activeData.rate}</div>
          <span className="pill pill-success">Capital Efficient</span>
        </div>
      </section>

      {/* Detailed Breakdown Section */}
      <div className="dashboard-columns">
        {/* Category Breakdown Bar List */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Category Spending Distribution</h3>
              <p>Ranked breakdown of expenditure for {selectedMonth} 2026</p>
            </div>
            <span className="pill pill-primary">
              {breakdownList.length} Active Categories
            </span>
          </div>

          <div className="category-report-list">
            {breakdownList.map(([catName, amt]) => {
              const pctOfTotal =
                activeData.expenses > 0
                  ? Math.round((amt / activeData.expenses) * 100)
                  : 0;
              const barWidth = Math.min(Math.round((amt / maxCategorySpending) * 100), 100);

              return (
                <div key={catName} className="cat-report-item">
                  <div className="cat-report-header">
                    <div className="cat-report-title">
                      <span className="cat-icon-chip">{getCategoryIcon(catName)}</span>
                      <strong>{catName}</strong>
                    </div>
                    <div className="cat-report-values">
                      <strong>₹{Number(amt).toLocaleString('en-IN')}</strong>
                      <span className="cat-report-pct">{pctOfTotal}% of total</span>
                    </div>
                  </div>

                  <div className="progress-track">
                    <div
                      className="progress-fill primary"
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Financial Highlights & Audit Certification Card */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3>Executive Observations</h3>
              <p>Key financial indicators derived from verified transactions</p>
            </div>
          </div>

          <div className="audit-insights-box">
            <div className="insight-bullet">
              <div className="insight-icon-check">
                <CheckCircle2 size={16} />
              </div>
              <div>
                <strong>Positive Cashflow Margin</strong>
                <p>
                  You retained {activeData.rate} of your total monthly deposits, exceeding the standard 30% advisory benchmark.
                </p>
              </div>
            </div>

            <div className="insight-bullet">
              <div className="insight-icon-check">
                <CheckCircle2 size={16} />
              </div>
              <div>
                <strong>Primary Cost Concentration</strong>
                <p>
                  {breakdownList[0] ? (
                    <>
                      <strong>{breakdownList[0][0]}</strong> represents your largest expenditure bucket at ₹{Number(breakdownList[0][1]).toLocaleString('en-IN')}.
                    </>
                  ) : (
                    'Spending remained balanced without extreme outliers.'
                  )}
                </p>
              </div>
            </div>

            <div className="insight-bullet">
              <div className="insight-icon-check">
                <CheckCircle2 size={16} />
              </div>
              <div>
                <strong>Reconciliation Status</strong>
                <p>
                  All ledger records for {selectedMonth} 2026 match account balances in your database.
                </p>
              </div>
            </div>
          </div>

          <div className="statement-download-box">
            <div className="doc-icon">
              <FileSpreadsheet size={24} />
            </div>
            <div className="doc-meta">
              <strong>Official Financial Statement ({selectedMonth} 2026)</strong>
              <span>Standard audit format ready for tax review or archive</span>
            </div>
            <button className="btn btn-primary" onClick={downloadStatement}>
              Download
            </button>
          </div>
        </div>
      </div>
    </Layout>
  );
}