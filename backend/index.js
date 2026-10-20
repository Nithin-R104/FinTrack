const express = require('express');
const cors = require('cors');
const prisma = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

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
    const users = await prisma.users.findMany();
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

app.get('/api/users/:id', async (req, res) => {
  try {
    const user = await prisma.users.findUnique({ where: { id: Number(req.params.id) } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

app.post('/api/users', async (req, res) => {
  try {
    const { name, email, password_hash, role } = req.body;
    const user = await prisma.users.create({
      data: { name, email, password_hash, role },
    });

    await prisma.accounts.create({
      data: {
        users: { connect: { id: user.id } },
        account_name: 'My Account',
        account_type: 'savings',
        balance: 0,
      },
    });

    res.status(201).json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

app.put('/api/users/:id', async (req, res) => {
  try {
    const { name, email } = req.body;
    const user = await prisma.users.update({
      where: { id: Number(req.params.id) },
      data: { name, email },
    });
    res.json(user);
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'User not found' });
    console.error(err);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

app.delete('/api/users/:id', async (req, res) => {
  try {
    const user = await prisma.users.delete({ where: { id: Number(req.params.id) } });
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

    if (!user || user.password_hash !== password) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    res.json({ message: 'Login successful', user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Login failed' });
  }
});

// ===== ACCOUNTS =====
app.get('/api/accounts', async (req, res) => {
  try {
    const accounts = await prisma.accounts.findMany();
    res.json(accounts);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch accounts' });
  }
});

app.post('/api/accounts', async (req, res) => {
  try {
    const { user_id, account_name, account_type, balance } = req.body;
    const account = await prisma.accounts.create({
      data: {
        users: { connect: { id: user_id } },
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

app.put('/api/accounts/:id', async (req, res) => {
  try {
    const { account_name, account_type, balance } = req.body;
    const account = await prisma.accounts.update({
      where: { id: Number(req.params.id) },
      data: { account_name, account_type, balance },
    });
    res.json(account);
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Account not found' });
    console.error(err);
    res.status(500).json({ error: 'Failed to update account' });
  }
});

app.delete('/api/accounts/:id', async (req, res) => {
  try {
    const account = await prisma.accounts.delete({ where: { id: Number(req.params.id) } });
    res.json({ message: 'Account deleted', account });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Account not found' });
    console.error(err);
    res.status(500).json({ error: 'Failed to delete account' });
  }
});

// ===== TRANSACTIONS =====
app.get('/api/transactions', async (req, res) => {
  try {
    const transactions = await prisma.transactions.findMany({
      orderBy: { transaction_date: 'desc' },
      include: { categories: true },
    });
    res.json(transactions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
});

app.post('/api/transactions', async (req, res) => {
  try {
    const { account_id, user_id, category_name, amount, transaction_date, merchant_name, description } = req.body;

    let category_id = null;
    if (category_name) {
      const category = await findOrCreateCategory(category_name);
      category_id = category.id;
    }

    const transaction = await prisma.transactions.create({
      data: {
        accounts: { connect: { id: account_id } },
        users: { connect: { id: user_id } },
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

app.put('/api/transactions/:id', async (req, res) => {
  try {
    const { amount, transaction_date, merchant_name, description } = req.body;
    const transaction = await prisma.transactions.update({
      where: { id: Number(req.params.id) },
      data: { amount, transaction_date: new Date(transaction_date), merchant_name, description },
    });
    res.json(transaction);
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Transaction not found' });
    console.error(err);
    res.status(500).json({ error: 'Failed to update transaction' });
  }
});

app.delete('/api/transactions/:id', async (req, res) => {
  try {
    const transaction = await prisma.transactions.delete({ where: { id: Number(req.params.id) } });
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
app.get('/api/budgets', async (req, res) => {
  try {
    const budgets = await prisma.budgets.findMany({
      include: { categories: true },
    });
    res.json(budgets);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch budgets' });
  }
});

app.post('/api/budgets', async (req, res) => {
  try {
    const { user_id, category_name, amount_limit, period, start_date, end_date } = req.body;

    const category = await findOrCreateCategory(category_name);

    const budget = await prisma.budgets.create({
      data: {
        users: { connect: { id: user_id } },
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

app.put('/api/budgets/:id', async (req, res) => {
  try {
    const { amount_limit } = req.body;
    const budget = await prisma.budgets.update({
      where: { id: Number(req.params.id) },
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

app.delete('/api/budgets/:id', async (req, res) => {
  try {
    const budget = await prisma.budgets.delete({ where: { id: Number(req.params.id) } });
    res.json({ message: 'Budget deleted', budget });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Budget not found' });
    console.error(err);
    res.status(500).json({ error: 'Failed to delete budget' });
  }
});

// ===== SAVINGS GOALS =====
app.get('/api/savings-goals', async (req, res) => {
  try {
    const goals = await prisma.savings_goals.findMany();
    res.json(goals);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch savings goals' });
  }
});

app.post('/api/savings-goals', async (req, res) => {
  try {
    const { user_id, goal_name, target_amount, current_amount, target_date } = req.body;
    const goal = await prisma.savings_goals.create({
      data: {
        users: { connect: { id: user_id } },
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

app.put('/api/savings-goals/:id', async (req, res) => {
  try {
    const { current_amount } = req.body;
    const goal = await prisma.savings_goals.update({
      where: { id: Number(req.params.id) },
      data: { current_amount },
    });
    res.json(goal);
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Savings goal not found' });
    console.error(err);
    res.status(500).json({ error: 'Failed to update savings goal' });
  }
});

app.delete('/api/savings-goals/:id', async (req, res) => {
  try {
    const goal = await prisma.savings_goals.delete({ where: { id: Number(req.params.id) } });
    res.json({ message: 'Savings goal deleted', goal });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Savings goal not found' });
    console.error(err);
    res.status(500).json({ error: 'Failed to delete savings goal' });
  }
});

app.listen(process.env.PORT || 5000, () => {
  console.log(`Server running on http://localhost:${process.env.PORT || 5000}`);
});

