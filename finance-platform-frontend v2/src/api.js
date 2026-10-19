const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  };

  if (options.body instanceof FormData) {
    // Let browser set the Content-Type with boundary for FormData
    delete config.headers['Content-Type'];
  }

  try {
    const res = await fetch(url, config);
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP error! status: ${res.status}`);
    }
    return await res.json();
  } catch (err) {
    console.error(`API Error on [${options.method || 'GET'} ${endpoint}]:`, err);
    throw err;
  }
}

// ===== API CLIENT =====
export const api = {
  // Health
  getHealth: () => request('/api/health'),

  // Auth
  login: (email, password) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (name, email, password) =>
    request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    }),

  // Dashboard Summary
  getDashboardSummary: (userId = 1) =>
    request(`/api/dashboard/summary?user_id=${userId}`),

  // Transactions
  getTransactions: (params = {}) => {
    const query = new URLSearchParams();
    if (params.user_id) query.append('user_id', params.user_id);
    if (params.category_id && params.category_id !== 'All') query.append('category_id', params.category_id);
    if (params.type && params.type !== 'All') query.append('type', params.type);
    if (params.search) query.append('search', params.search);
    if (params.limit) query.append('limit', params.limit);
    const qs = query.toString();
    return request(`/api/transactions${qs ? `?${qs}` : ''}`);
  },
  createTransaction: (data) =>
    request('/api/transactions', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateTransaction: (id, data) =>
    request(`/api/transactions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteTransaction: (id) =>
    request(`/api/transactions/${id}`, {
      method: 'DELETE',
    }),

  // Categories
  getCategories: () => request('/api/categories'),
  createCategory: (data) =>
    request('/api/categories', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Budgets
  getBudgets: (userId = 1) => request(`/api/budgets?user_id=${userId}`),
  createBudget: (data) =>
    request('/api/budgets', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateBudget: (id, data) =>
    request(`/api/budgets/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteBudget: (id) =>
    request(`/api/budgets/${id}`, {
      method: 'DELETE',
    }),

  // Savings Goals
  getSavingsGoals: (userId = 1) =>
    request(`/api/savings-goals?user_id=${userId}`),
  createSavingsGoal: (data) =>
    request('/api/savings-goals', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateSavingsGoal: (id, data) =>
    request(`/api/savings-goals/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteSavingsGoal: (id) =>
    request(`/api/savings-goals/${id}`, {
      method: 'DELETE',
    }),

  // Reports
  getMonthlyReports: (userId = 1) =>
    request(`/api/reports/monthly?user_id=${userId}`),

  // Upload & Statements
  uploadStatement: (formData) =>
    request('/api/upload', {
      method: 'POST',
      body: formData,
    }),
  getUploadHistory: (userId = 1) =>
    request(`/api/upload/history?user_id=${userId}`),

  // Advisor
  getAdvisorHistory: (userId = 1) =>
    request(`/api/advisor/history?user_id=${userId}`),
  sendAdvisorMessage: (userId = 1, message) =>
    request('/api/advisor/chat', {
      method: 'POST',
      body: JSON.stringify({ user_id: userId, message }),
    }),
};
