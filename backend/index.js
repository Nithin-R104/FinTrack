const express = require('express');
const cors = require('cors');
const { randomBytes, scryptSync, timingSafeEqual } = require('crypto');
const jwt = require('jsonwebtoken');
const prisma = require('./db');
const { getFinancialHealthScore, getUserFinancialContext } = require('./services/financialHealthService');
const { checkAiStatus, chatWithAdvisor } = require('./services/aiService');

const app = express();
app.use(cors());
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET must be configured in the environment');
}
const revokedTokens = new Set();

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  return `scrypt:${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
}

function passwordMatches(password, storedPassword) {
  if (!storedPassword || typeof storedPassword !== 'string') return false;
  const [scheme, salt, storedHash] = storedPassword.split(':');
  if (scheme !== 'scrypt' || !salt || !storedHash) return storedPassword === password;
  const expected = Buffer.from(storedHash, 'hex');
  const actual = scryptSync(password, salt, expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function generateToken(user) {
  return jwt.sign(
    {
      id: user.id,
      name: user.name,
      email: user.email,
      role: (user.role || 'user').toLowerCase(),
    },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
}

function requireUser(req, res, next) {
  const authHeader = req.get('authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();

  if (!token) {
    return res.status(401).json({ error: 'Please log in to continue. Authentication token missing.' });
  }

  if (revokedTokens.has(token)) {
    return res.status(401).json({ error: 'Session has been invalidated. Please log in again.' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    req.userId = decoded.id;
    req.userRole = (decoded.role || 'user').toLowerCase();
    req.token = token;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Session expired. Please log in again.' });
    }
    return res.status(401).json({ error: 'Invalid authentication token.' });
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const currentRole = (req.userRole || req.user.role || 'user').toLowerCase();
    const authorized = allowedRoles.map(r => r.toLowerCase()).includes(currentRole);

    if (!authorized) {
      return res.status(403).json({
        error: `Access denied. Role '${currentRole}' does not have sufficient permissions. Required role: ${allowedRoles.join(' or ')}`,
      });
    }
    next();
  };
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: (user.role || 'user').toLowerCase(),
  };
}

app.get('/', (req, res) => {
  res.send('Server is running!');
});

app.get('/api/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', db: 'connected' });
  } catch (err) {
    console.error('Health check failed:', err);
    res.status(500).json({ status: 'error', db: 'disconnected' });
  }
});

// Helper: find a category by name, or create it if it doesn't exist yet
async function findOrCreateCategory(name) {
  let category = await prisma.categories.findFirst({ where: { name } });
  if (category) return category;
  return prisma.categories.create({ data: { name } });
}

// ===== AUTH / USER INFO =====
app.get('/api/me', requireUser, async (req, res) => {
  try {
    const user = await prisma.users.findUnique({
      where: { id: req.userId },
      select: { id: true, name: true, email: true, role: true, created_at: true },
    });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({
      ...user,
      role: (user.role || 'user').toLowerCase(),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch user information' });
  }
});

// ===== USERS (Admin-only list) =====
app.get('/api/users', requireUser, requireRole('admin'), async (req, res) => {
  try {
    const users = await prisma.users.findMany({
      select: { id: true, name: true, email: true, role: true, created_at: true },
      orderBy: { id: 'asc' },
    });
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

app.get('/api/users/:id', requireUser, async (req, res) => {
  try {
    const targetId = Number(req.params.id);
    if (req.userRole !== 'admin' && targetId !== req.userId) {
      return res.status(403).json({ error: 'Access denied: You can only view your own profile' });
    }
    const user = await prisma.users.findUnique({
      where: { id: targetId },
      select: { id: true, name: true, email: true, role: true, created_at: true },
    });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

app.post('/api/users', async (req, res) => {
  try {
    const { name, email, password_hash } = req.body;
    if (!name || !email || !password_hash) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    // All newly registered users are created with role 'user'. Admin role can only be assigned via promotion by an existing admin.
    const user = await prisma.users.create({
      data: {
        name,
        email,
        password_hash: hashPassword(password_hash),
        role: 'user',
      },
    });

    await prisma.accounts.create({
      data: {
        users: { connect: { id: user.id } },
        account_name: 'My Account',
        account_type: 'savings',
        balance: 0,
      },
    });

    const token = generateToken(user);
    res.status(201).json({
      ...publicUser(user),
      token,
    });
  } catch (err) {
    if (err.code === 'P2002') return res.status(409).json({ error: 'An account with this email already exists' });
    console.error(err);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

app.put('/api/users/:id', requireUser, async (req, res) => {
  try {
    const targetId = Number(req.params.id);
    if (req.userRole !== 'admin' && targetId !== req.userId) {
      return res.status(403).json({ error: 'Access denied: You can only edit your own profile' });
    }
    const { name, email } = req.body;
    const user = await prisma.users.update({
      where: { id: targetId },
      data: { name, email },
      select: { id: true, name: true, email: true, role: true },
    });
    res.json(user);
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'User not found' });
    console.error(err);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

app.delete('/api/users/:id', requireUser, async (req, res) => {
  try {
    const targetId = Number(req.params.id);
    if (req.userRole !== 'admin' && targetId !== req.userId) {
      return res.status(403).json({ error: 'Access denied: You can only delete your own profile' });
    }
    const user = await prisma.users.delete({
      where: { id: targetId },
      select: { id: true, name: true, email: true, role: true },
    });
    res.json({ message: 'User deleted', user });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'User not found' });
    console.error(err);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

// ===== ADMIN ENDPOINTS =====
app.get('/api/admin/users', requireUser, requireRole('admin'), async (req, res) => {
  try {
    const users = await prisma.users.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        created_at: true,
        _count: {
          select: {
            accounts: true,
            transactions: true,
            budgets: true,
          },
        },
      },
      orderBy: { id: 'asc' },
    });
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch admin users data' });
  }
});

app.patch('/api/admin/users/:id/role', requireUser, requireRole('admin'), async (req, res) => {
  try {
    const targetId = Number(req.params.id);
    const { role } = req.body;
    const normalizedRole = String(role || '').toLowerCase();

    if (!['admin', 'user'].includes(normalizedRole)) {
      return res.status(400).json({ error: 'Invalid role. Allowed roles are: admin, user' });
    }

    const updatedUser = await prisma.users.update({
      where: { id: targetId },
      data: { role: normalizedRole },
      select: { id: true, name: true, email: true, role: true },
    });

    res.json({ message: `Role updated successfully to ${normalizedRole}`, user: updatedUser });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'User not found' });
    console.error(err);
    res.status(500).json({ error: 'Failed to update user role' });
  }
});

app.get('/api/admin/stats', requireUser, requireRole('admin'), async (req, res) => {
  try {
    const [totalUsers, adminCount, userCount, totalAccounts, totalTransactions, totalVolume] = await Promise.all([
      prisma.users.count(),
      prisma.users.count({ where: { role: 'admin' } }),
      prisma.users.count({ where: { role: 'user' } }),
      prisma.accounts.count(),
      prisma.transactions.count(),
      prisma.transactions.aggregate({
        _sum: { amount: true },
      }),
    ]);

    res.json({
      totalUsers,
      roleDistribution: {
        admin: adminCount,
        user: userCount,
      },
      totalAccounts,
      totalTransactions,
      totalVolume: totalVolume._sum.amount || 0,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch admin statistics' });
  }
});

// ===== LOGIN =====
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await prisma.users.findUnique({ where: { email } });

    if (!user || !passwordMatches(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (!user.password_hash.startsWith('scrypt:')) {
      await prisma.users.update({
        where: { id: user.id },
        data: { password_hash: hashPassword(password) },
      });
    }

    const token = generateToken(user);
    res.json({
      message: 'Login successful',
      token,
      user: publicUser(user),
    });
  } catch (err) {
    console.error('[Login Error]:', err.message);
    res.status(500).json({ error: 'Login failed' });
  }
});

// ===== LOGOUT =====
app.post('/api/logout', requireUser, (req, res) => {
  if (req.token) {
    revokedTokens.add(req.token);
  }
  res.json({ message: 'Logout successful' });
});

// ===== ACCOUNTS =====
app.get('/api/accounts', requireUser, async (req, res) => {
  try {
    const accounts = await prisma.accounts.findMany({ where: { user_id: req.userId } });
    res.json(accounts);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch accounts' });
  }
});

app.post('/api/accounts', requireUser, async (req, res) => {
  try {
    const { account_name, account_type, balance } = req.body;
    const account = await prisma.accounts.create({
      data: {
        users: { connect: { id: req.userId } },
        account_name,
        account_type,
        balance,
      },
    });
    res.status(201).json(account);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create account' });
  }
});

app.put('/api/accounts/:id', requireUser, async (req, res) => {
  try {
    const { account_name, account_type, balance } = req.body;
    const existingAccount = await prisma.accounts.findFirst({
      where: { id: Number(req.params.id), user_id: req.userId },
    });
    if (!existingAccount) return res.status(404).json({ error: 'Account not found' });

    const account = await prisma.accounts.update({
      where: { id: existingAccount.id },
      data: { account_name, account_type, balance },
    });
    res.json(account);
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Account not found' });
    console.error(err);
    res.status(500).json({ error: 'Failed to update account' });
  }
});

app.delete('/api/accounts/:id', requireUser, async (req, res) => {
  try {
    const existingAccount = await prisma.accounts.findFirst({
      where: { id: Number(req.params.id), user_id: req.userId },
    });
    if (!existingAccount) return res.status(404).json({ error: 'Account not found' });
    const account = await prisma.accounts.delete({ where: { id: existingAccount.id } });
    res.json({ message: 'Account deleted', account });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Account not found' });
    console.error(err);
    res.status(500).json({ error: 'Failed to delete account' });
  }
});

// ===== TRANSACTIONS =====
app.get('/api/transactions', requireUser, async (req, res) => {
  try {
    const transactions = await prisma.transactions.findMany({
      where: { user_id: req.userId },
      orderBy: { transaction_date: 'desc' },
      include: { categories: true },
    });
    res.json(transactions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
});

app.post('/api/transactions', requireUser, async (req, res) => {
  try {
    const { account_id, category_name, amount, transaction_date, merchant_name, description } = req.body;
    if (!account_id || !Number.isFinite(Number(amount)) || !transaction_date || !merchant_name) {
      return res.status(400).json({ error: 'Account, amount, date, and merchant are required' });
    }

    const account = await prisma.accounts.findFirst({
      where: { id: Number(account_id), user_id: req.userId },
    });
    if (!account) return res.status(404).json({ error: 'Account not found for this user' });

    let category_id = null;
    if (category_name) {
      const category = await findOrCreateCategory(category_name);
      category_id = category.id;
    }

    const transaction = await prisma.transactions.create({
      data: {
        accounts: { connect: { id: account_id } },
        users: { connect: { id: req.userId } },
        ...(category_id && { categories: { connect: { id: category_id } } }),
        amount,
        transaction_date: new Date(transaction_date),
        merchant_name,
        description,
      },
      include: { categories: true },
    });
    res.status(201).json(transaction);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create transaction' });
  }
});

app.put('/api/transactions/:id', requireUser, async (req, res) => {
  try {
    const { amount, transaction_date, merchant_name, description } = req.body;
    const existingTransaction = await prisma.transactions.findFirst({
      where: { id: Number(req.params.id), user_id: req.userId },
    });
    if (!existingTransaction) return res.status(404).json({ error: 'Transaction not found' });

    const transaction = await prisma.transactions.update({
      where: { id: existingTransaction.id },
      data: { amount, transaction_date: new Date(transaction_date), merchant_name, description },
    });
    res.json(transaction);
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Transaction not found' });
    console.error(err);
    res.status(500).json({ error: 'Failed to update transaction' });
  }
});

app.delete('/api/transactions/:id', requireUser, async (req, res) => {
  try {
    const transaction = await prisma.transactions.findFirst({
      where: { id: Number(req.params.id), user_id: req.userId },
    });
    if (!transaction) return res.status(404).json({ error: 'Transaction not found' });
    await prisma.transactions.delete({ where: { id: transaction.id } });
    res.json({ message: 'Transaction deleted', transaction });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Transaction not found' });
    console.error(err);
    res.status(500).json({ error: 'Failed to delete transaction' });
  }
});

// ===== CATEGORIES =====
app.get('/api/categories', async (req, res) => {
  try {
    const categories = await prisma.categories.findMany();
    res.json(categories);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

app.post('/api/categories', async (req, res) => {
  try {
    const { name, icon, color } = req.body;
    const category = await prisma.categories.create({ data: { name, icon, color } });
    res.status(201).json(category);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create category' });
  }
});

// ===== BUDGETS =====
app.get('/api/budgets', requireUser, async (req, res) => {
  try {
    const budgets = await prisma.budgets.findMany({
      where: { user_id: req.userId },
      include: { categories: true },
    });
    res.json(budgets);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch budgets' });
  }
});

app.post('/api/budgets', requireUser, async (req, res) => {
  try {
    const { category_name, amount_limit, period, start_date, end_date } = req.body;
    if (!category_name || !Number.isFinite(Number(amount_limit)) || Number(amount_limit) <= 0 || !start_date) {
      return res.status(400).json({ error: 'Category, positive limit, and start date are required' });
    }

    const category = await findOrCreateCategory(category_name);

    const budget = await prisma.budgets.create({
      data: {
        users: { connect: { id: req.userId } },
        categories: { connect: { id: category.id } },
        amount_limit,
        period: period || 'monthly',
        start_date: new Date(start_date),
        end_date: end_date ? new Date(end_date) : null,
      },
      include: { categories: true },
    });
    res.status(201).json(budget);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create budget' });
  }
});

app.put('/api/budgets/:id', requireUser, async (req, res) => {
  try {
    const { amount_limit } = req.body;
    const existingBudget = await prisma.budgets.findFirst({
      where: { id: Number(req.params.id), user_id: req.userId },
    });
    if (!existingBudget) return res.status(404).json({ error: 'Budget not found' });

    const budget = await prisma.budgets.update({
      where: { id: existingBudget.id },
      data: { amount_limit },
      include: { categories: true },
    });
    res.json(budget);
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Budget not found' });
    console.error(err);
    res.status(500).json({ error: 'Failed to update budget' });
  }
});

app.delete('/api/budgets/:id', requireUser, async (req, res) => {
  try {
    const existingBudget = await prisma.budgets.findFirst({
      where: { id: Number(req.params.id), user_id: req.userId },
    });
    if (!existingBudget) return res.status(404).json({ error: 'Budget not found' });
    const budget = await prisma.budgets.delete({ where: { id: existingBudget.id } });
    res.json({ message: 'Budget deleted', budget });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Budget not found' });
    console.error(err);
    res.status(500).json({ error: 'Failed to delete budget' });
  }
});

// ===== SAVINGS GOALS =====
app.get('/api/savings-goals', requireUser, async (req, res) => {
  try {
    const goals = await prisma.savings_goals.findMany({ where: { user_id: req.userId } });
    res.json(goals);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch savings goals' });
  }
});

app.post('/api/savings-goals', requireUser, async (req, res) => {
  try {
    const { goal_name, target_amount, current_amount, target_date } = req.body;
    if (!goal_name || !Number.isFinite(Number(target_amount)) || Number(target_amount) <= 0) {
      return res.status(400).json({ error: 'Goal name and positive target amount are required' });
    }

    const goal = await prisma.savings_goals.create({
      data: {
        users: { connect: { id: req.userId } },
        goal_name,
        target_amount,
        current_amount: current_amount || 0,
        target_date: target_date ? new Date(target_date) : null,
      },
    });
    res.status(201).json(goal);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create savings goal' });
  }
});

app.put('/api/savings-goals/:id', requireUser, async (req, res) => {
  try {
    const { current_amount } = req.body;
    const existingGoal = await prisma.savings_goals.findFirst({
      where: { id: Number(req.params.id), user_id: req.userId },
    });
    if (!existingGoal) return res.status(404).json({ error: 'Savings goal not found' });

    const goal = await prisma.savings_goals.update({
      where: { id: existingGoal.id },
      data: { current_amount },
    });
    res.json(goal);
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Savings goal not found' });
    console.error(err);
    res.status(500).json({ error: 'Failed to update savings goal' });
  }
});

app.delete('/api/savings-goals/:id', requireUser, async (req, res) => {
  try {
    const existingGoal = await prisma.savings_goals.findFirst({
      where: { id: Number(req.params.id), user_id: req.userId },
    });
    if (!existingGoal) return res.status(404).json({ error: 'Savings goal not found' });
    const goal = await prisma.savings_goals.delete({ where: { id: existingGoal.id } });
    res.json({ message: 'Savings goal deleted', goal });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Savings goal not found' });
    console.error(err);
    res.status(500).json({ error: 'Failed to delete savings goal' });
  }
});

// ===== AI & FINANCIAL HEALTH ENDPOINTS =====

// Check local Phi-4-mini / Ollama status
app.get('/api/ai/status', async (req, res) => {
  try {
    const status = await checkAiStatus();
    res.json(status);
  } catch (err) {
    res.status(500).json({ available: false, error: err.message });
  }
});

// Get personalized financial health score & AI explanation
app.get('/api/financial-health', requireUser, async (req, res) => {
  try {
    const forceRecalculate = req.query.refresh === 'true';
    const result = await getFinancialHealthScore(req.userId, forceRecalculate);
    res.json(result);
  } catch (err) {
    console.error('[Financial Health Error]:', err);
    res.status(500).json({ error: 'Failed to calculate financial health score' });
  }
});

// Explicitly trigger a health score recalculation
app.post('/api/financial-health/recalculate', requireUser, async (req, res) => {
  try {
    const result = await getFinancialHealthScore(req.userId, true);
    res.json(result);
  } catch (err) {
    console.error('[Financial Health Recalculate Error]:', err);
    res.status(500).json({ error: 'Failed to recalculate financial health score' });
  }
});

// Get conversation history for authenticated user
app.get('/api/advisor/history', requireUser, async (req, res) => {
  try {
    const history = await prisma.advisor_conversations.findMany({
      where: { user_id: req.userId },
      orderBy: { created_at: 'asc' },
      take: 60,
    });
    res.json(history);
  } catch (err) {
    console.error('[Advisor History Error]:', err);
    res.status(500).json({ error: 'Failed to fetch advisor history' });
  }
});

// Clear conversation history for authenticated user
app.delete('/api/advisor/history', requireUser, async (req, res) => {
  try {
    await prisma.advisor_conversations.deleteMany({
      where: { user_id: req.userId },
    });
    res.json({ message: 'Conversation history cleared' });
  } catch (err) {
    console.error('[Clear Advisor History Error]:', err);
    res.status(500).json({ error: 'Failed to clear conversation history' });
  }
});

// Send message to AI Financial Advisor (Phi-4-mini)
app.post('/api/advisor/chat', requireUser, async (req, res) => {
  try {
    const { message } = req.body;
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const cleanMessage = message.trim().slice(0, 1000);

    // 1. Fetch current verified financial context for this authenticated user
    const context = await getUserFinancialContext(req.userId);

    // 2. Fetch recent conversation history
    const pastConversations = await prisma.advisor_conversations.findMany({
      where: { user_id: req.userId },
      orderBy: { created_at: 'desc' },
      take: 6,
    });
    const history = pastConversations.reverse().map(c => ({
      role: c.role === 'user' ? 'user' : 'assistant',
      content: c.message,
    }));

    // 3. Generate AI response using local Phi-4-mini
    const aiResponse = await chatWithAdvisor({
      message: cleanMessage,
      context,
      history,
    });

    // 4. Save to advisor_conversations
    try {
      await prisma.advisor_conversations.create({
        data: {
          users: { connect: { id: req.userId } },
          role: 'user',
          message: cleanMessage,
        },
      });
      await prisma.advisor_conversations.create({
        data: {
          users: { connect: { id: req.userId } },
          role: 'assistant',
          message: aiResponse.reply,
        },
      });
    } catch (saveErr) {
      console.warn('[Advisor Conversation Save Warning]:', saveErr.message);
    }

    res.json({
      reply: aiResponse.reply,
      source: aiResponse.source,
      warning: aiResponse.warning || null,
      contextSnapshot: {
        monthlyIncome: context.monthlyIncome,
        monthlySpending: context.monthlySpending,
        netFlow: context.netFlow,
        savingsRate: context.savingsRate,
        totalBalance: context.totalBalance,
        topCategory: context.topCategories?.[0] || null,
      },
    });
  } catch (err) {
    console.error('[Advisor Chat Error]:', err);
    res.status(500).json({ error: 'Failed to process advisor request' });
  }
});


const PORT = process.env.PORT || 5000;

app.get('/api/db-health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ database: 'connected' });
  } catch (error) {
    console.error('Database health check failed:', error.message);
    res.status(503).json({ database: 'disconnected' });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = app;
