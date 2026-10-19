import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ArrowLeftRight,
  PieChart,
  Target,
  UploadCloud,
  BarChart3,
  Sparkles,
  LogOut,
  Bell,
  Menu,
  X,
  PlusCircle,
  CheckCircle2,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Modal from './Modal';
import { api } from '../api';

export default function Layout({ children, pageTitle, pageSubtitle, onTransactionCreated }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [quickAddModal, setQuickAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Quick transaction form state
  const [quickTx, setQuickTx] = useState({
    merchant_name: '',
    category_name: 'Food & Dining',
    type: 'expense',
    amount: '',
    transaction_date: new Date().toISOString().split('T')[0],
    description: '',
  });

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
    { path: '/budgets', label: 'Budgets', icon: PieChart },
    { path: '/savings-goals', label: 'Savings Goals', icon: Target },
    { path: '/upload', label: 'Upload Statements', icon: UploadCloud },
    { path: '/reports', label: 'Reports', icon: BarChart3 },
  ];

  const aiItem = { path: '/advisor', label: 'AI Advisor', icon: Sparkles };

  function handleLogout() {
    logout();
    navigate('/login');
  }

  async function handleQuickAdd(e) {
    e.preventDefault();
    if (!quickTx.merchant_name || !quickTx.amount) {
      alert('Please provide merchant name and amount');
      return;
    }
    if (Number(quickTx.amount) <= 0) {
      alert('Amount must be positive');
      return;
    }

    try {
      setSubmitting(true);
      await api.createTransaction({
        user_id: user?.id || 1,
        merchant_name: quickTx.merchant_name,
        category_name: quickTx.category_name,
        type: quickTx.type,
        amount: Number(quickTx.amount),
        transaction_date: quickTx.transaction_date,
        description: quickTx.description,
      });

      setQuickTx({
        merchant_name: '',
        category_name: 'Food & Dining',
        type: 'expense',
        amount: '',
        transaction_date: new Date().toISOString().split('T')[0],
        description: '',
      });
      setQuickAddModal(false);
      if (onTransactionCreated) {
        onTransactionCreated();
      } else {
        // Reload or trigger navigation
        window.dispatchEvent(new CustomEvent('fintrack:transaction-added'));
      }
    } catch (err) {
      alert('Failed to add transaction: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const userInitials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'AM';

  return (
    <div className="fintrack-shell">
      {/* Mobile Menu Backdrop */}
      {mobileMenuOpen && (
        <div
          className="mobile-backdrop"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`fintrack-sidebar ${mobileMenuOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-logo">
            <span className="brand-currency">₹</span>
          </div>
          <div className="brand-text">
            <h2>FinTrack</h2>
            <span>Financial Intelligence</span>
          </div>
          <button
            className="mobile-close-btn"
            onClick={() => setMobileMenuOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="nav-group-label">MAIN NAVIGATION</div>
        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`sidebar-link ${isActive ? 'active' : ''}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                <Icon size={19} className="nav-icon" />
                <span>{item.label}</span>
                {isActive && <div className="active-glow" />}
              </Link>
            );
          })}

          <div className="nav-group-label">INTELLIGENCE</div>
          <Link
            to={aiItem.path}
            className={`sidebar-link ai-link ${
              location.pathname === aiItem.path ? 'active' : ''
            }`}
            onClick={() => setMobileMenuOpen(false)}
          >
            <Sparkles size={19} className="ai-nav-icon" />
            <span>{aiItem.label}</span>
            <span className="ai-badge">PRO</span>
          </Link>
        </nav>

        {/* Sidebar System Status */}
        <div className="sidebar-health-status">
          <div className="status-dot pulse" />
          <div className="status-info">
            <span className="status-title">PostgreSQL Database</span>
            <span className="status-sub">Connected & Healthy</span>
          </div>
        </div>

        {/* Sidebar User Card */}
        <div className="sidebar-footer">
          <div className="user-profile-badge">
            <div className="avatar-circle">{userInitials}</div>
            <div className="user-details">
              <strong>{user?.name || 'Ajitesh Mohan'}</strong>
              <small>{user?.email || 'ajitesh@example.com'}</small>
            </div>
          </div>
          <button
            className="sidebar-logout-icon"
            onClick={handleLogout}
            title="Log out of FinTrack"
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="fintrack-main-wrapper">
        {/* Top Navbar */}
        <header className="fintrack-topbar">
          <div className="topbar-left">
            <button
              className="hamburger-btn"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle navigation"
            >
              <Menu size={22} />
            </button>
            <div className="page-heading">
              <h1>{pageTitle || 'Dashboard'}</h1>
              {pageSubtitle && <p>{pageSubtitle}</p>}
            </div>
          </div>

          <div className="topbar-right">
            {/* Quick Add Button */}
            <button
              className="btn btn-primary topbar-action-btn"
              onClick={() => setQuickAddModal(true)}
            >
              <PlusCircle size={17} />
              <span>New Transaction</span>
            </button>

            {/* Notifications Button */}
            <div className="popover-wrapper">
              <button
                className={`topbar-icon-btn ${showNotifications ? 'active' : ''}`}
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  setShowProfileMenu(false);
                }}
                aria-label="Notifications"
              >
                <Bell size={18} />
                <span className="notification-bubble">2</span>
              </button>

              {showNotifications && (
                <div className="popover-menu notification-dropdown">
                  <div className="popover-header">
                    <h4>Notifications</h4>
                    <span className="pill pill-success">2 New</span>
                  </div>
                  <div className="notification-list">
                    <div className="notification-item">
                      <div className="notification-icon success">
                        <CheckCircle2 size={16} />
                      </div>
                      <div className="notification-text">
                        <strong>Budget on Track</strong>
                        <p>Food & Dining spending is within the monthly limit.</p>
                        <small>Today • 10:30 AM</small>
                      </div>
                    </div>
                    <div className="notification-item">
                      <div className="notification-icon warning">
                        <TrendingUp size={16} />
                      </div>
                      <div className="notification-text">
                        <strong>Savings Goal Progress</strong>
                        <p>Emergency Fund reached 65% of its target.</p>
                        <small>Yesterday</small>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Profile Avatar & Menu */}
            <div className="popover-wrapper">
              <button
                className="user-avatar-btn"
                onClick={() => {
                  setShowProfileMenu(!showProfileMenu);
                  setShowNotifications(false);
                }}
              >
                {userInitials}
              </button>

              {showProfileMenu && (
                <div className="popover-menu profile-dropdown">
                  <div className="profile-dropdown-header">
                    <div className="avatar-circle large">{userInitials}</div>
                    <div>
                      <strong>{user?.name || 'Ajitesh Mohan'}</strong>
                      <small>{user?.email || 'ajitesh@example.com'}</small>
                    </div>
                  </div>
                  <div className="popover-divider" />
                  <div className="profile-dropdown-links">
                    <Link
                      to="/advisor"
                      className="dropdown-item"
                      onClick={() => setShowProfileMenu(false)}
                    >
                      <Sparkles size={16} />
                      <span>AI Insights</span>
                    </Link>
                    <Link
                      to="/reports"
                      className="dropdown-item"
                      onClick={() => setShowProfileMenu(false)}
                    >
                      <BarChart3 size={16} />
                      <span>Financial Reports</span>
                    </Link>
                  </div>
                  <div className="popover-divider" />
                  <button className="dropdown-logout" onClick={handleLogout}>
                    <LogOut size={16} />
                    <span>Log Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="fintrack-page-container">{children}</main>
      </div>

      {/* Global Quick Add Transaction Modal */}
      <Modal
        isOpen={quickAddModal}
        onClose={() => setQuickAddModal(false)}
        title="Add New Transaction"
      >
        <form onSubmit={handleQuickAdd} className="standard-form">
          <div className="form-row">
            <div className="form-group">
              <label>Merchant / Payee *</label>
              <input
                type="text"
                placeholder="e.g. Swiggy, Netflix, Amazon"
                required
                value={quickTx.merchant_name}
                onChange={(e) =>
                  setQuickTx({ ...quickTx, merchant_name: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label>Type *</label>
              <select
                value={quickTx.type}
                onChange={(e) =>
                  setQuickTx({ ...quickTx, type: e.target.value })
                }
              >
                <option value="expense">Expense (-)</option>
                <option value="income">Income (+)</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Amount (₹) *</label>
              <input
                type="number"
                step="0.01"
                placeholder="0.00"
                required
                value={quickTx.amount}
                onChange={(e) =>
                  setQuickTx({ ...quickTx, amount: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label>Category *</label>
              <select
                value={quickTx.category_name}
                onChange={(e) =>
                  setQuickTx({ ...quickTx, category_name: e.target.value })
                }
              >
                <option value="Food & Dining">Food & Dining</option>
                <option value="Shopping">Shopping</option>
                <option value="Transport">Transport</option>
                <option value="Entertainment">Entertainment</option>
                <option value="Bills & Utilities">Bills & Utilities</option>
                <option value="Healthcare">Healthcare</option>
                <option value="Education">Education</option>
                <option value="Investments">Investments</option>
                <option value="Income">Income</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Date *</label>
              <input
                type="date"
                required
                value={quickTx.transaction_date}
                onChange={(e) =>
                  setQuickTx({ ...quickTx, transaction_date: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label>Notes / Description</label>
              <input
                type="text"
                placeholder="Optional description"
                value={quickTx.description}
                onChange={(e) =>
                  setQuickTx({ ...quickTx, description: e.target.value })
                }
              />
            </div>
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setQuickAddModal(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? 'Saving...' : 'Add Transaction'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
