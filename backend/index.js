const express = require('express');
const cors = require('cors');
const { randomBytes, scryptSync, timingSafeEqual } = require('crypto');
const prisma = require('./db');
const { getFinancialHealthScore, getUserFinancialContext } = require('./services/financialHealthService');
const { checkAiStatus, chatWithAdvisor } = require('./services/aiService');

const app = express();
app.use(cors());
app.use(express.json());

const sessions = new Map();

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  return `scrypt:${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
}

function passwordMatches(password, storedPassword) {
  const [scheme, salt, storedHash] = storedPassword.split(':');
  if (scheme !== 'scrypt' || !salt || !storedHash) return storedPassword === password;
  const expected = Buffer.from(storedHash, 'hex');
  const actual = scryptSync(password, salt, expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function requireUser(req, res, next) {
  const token = req.get('authorization')?.replace(/^Bearer\s+/i, '');
  const userId = token && sessions.get(token);
  if (!userId) return res.status(401).json({ error: 'Please log in to continue' });
  req.userId = userId;
  next();
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

app.get('/', (req, res) => {
  res.send('Server is running!');
});

// Helper: find a category by name, or create it if it doesn't exist yet
async function findOrCreateCategory(name) {
  let category = await prisma.categories.findFirst({ where: { name } });
  if (category) return category;
  return prisma.categories.create({ data: { name } });
}

// ===== USERS =====
app.get('/api/users', async (req, res) => {
  try {
    const users = await prisma.users.findMany({
      select: { id: true, name: true, email: true },
    });
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

app.get('/api/users/:id', async (req, res) => {
  try {
    const user = await prisma.users.findUnique({
      where: { id: Number(req.params.id) },
      select: { id: true, name: true, email: true },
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

    const user = await prisma.users.create({
      data: { name, email, password_hash: hashPassword(password_hash) },
    });

    await prisma.accounts.create({
      data: {
        users: { connect: { id: user.id } },
        account_name: 'My Account',
        account_type: 'savings',
        balance: 0,
      },
    });

    res.status(201).json(publicUser(user));
  } catch (err) {
    if (err.code === 'P2002') return res.status(409).json({ error: 'An account with this email already exists' });
    console.error(err);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

app.put('/api/users/:id', requireUser, async (req, res) => {
  try {
    const { name, email } = req.body;
    if (Number(req.params.id) !== req.userId) return res.status(404).json({ error: 'User not found' });
    const user = await prisma.users.update({
      where: { id: Number(req.params.id) },
      data: { name, email },
      select: { id: true, name: true, email: true },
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
    if (Number(req.params.id) !== req.userId) return res.status(404).json({ error: 'User not found' });
    const user = await prisma.users.delete({
      where: { id: Number(req.params.id) },
      select: { id: true, name: true, email: true },
    });
    res.json({ message: 'User deleted', user });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'User not found' });
    console.error(err);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

// ===== LOGIN =====
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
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

    const token = randomBytes(32).toString('hex');
    sessions.set(token, user.id);
    res.json({ message: 'Login successful', token, user: publicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Login failed' });
  }
});

// ===== LOGOUT =====
app.post('/api/logout', requireUser, (req, res) => {
  const token = req.get('authorization')?.replace(/^Bearer\s+/i, '');
  if (token) sessions.delete(token);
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

app.listen(process.env.PORT || 5000, () => {
  console.log(`Server running on http://localhost:${process.env.PORT || 5000}`);
});
