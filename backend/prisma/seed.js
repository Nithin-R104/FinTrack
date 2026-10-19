const prisma = require('../db');

async function main() {
  console.log('🌱 Seeding database...');

  // 1. Create or find default user
  let user = await prisma.users.findUnique({
    where: { email: 'ajitesh@example.com' },
  });

  if (!user) {
    user = await prisma.users.create({
      data: {
        name: 'Ajitesh Mohan',
        email: 'ajitesh@example.com',
        password_hash: 'password123',
      },
    });
    console.log(`Created user: ${user.name} (${user.email})`);
  } else {
    console.log(`User already exists: ${user.name}`);
  }

  // 2. Create default account
  let account = await prisma.accounts.findFirst({
    where: { user_id: user.id },
  });

  if (!account) {
    account = await prisma.accounts.create({
      data: {
        user_id: user.id,
        account_name: 'Primary Checking / Savings',
        account_type: 'savings',
        balance: 84250.0,
      },
    });
    console.log(`Created account: ${account.account_name}`);
  }

  // 3. Categories
  const categoryDefs = [
    { name: 'Income', icon: '💰', color: '#10b981' },
    { name: 'Food & Dining', icon: '🍔', color: '#f59e0b' },
    { name: 'Shopping', icon: '🛍️', color: '#ec4899' },
    { name: 'Transport', icon: '🚗', color: '#3b82f6' },
    { name: 'Entertainment', icon: '🎬', color: '#8b5cf6' },
    { name: 'Bills & Utilities', icon: '💡', color: '#ef4444' },
    { name: 'Healthcare', icon: '🩺', color: '#06b6d4' },
    { name: 'Education', icon: '📚', color: '#6366f1' },
    { name: 'Investments', icon: '📈', color: '#14b8a6' },
  ];

  const categoryMap = {};
  for (const cat of categoryDefs) {
    let existing = await prisma.categories.findFirst({
      where: { name: cat.name },
    });
    if (!existing) {
      existing = await prisma.categories.create({
        data: {
          name: cat.name,
          icon: cat.icon,
          color: cat.color,
          user_id: user.id,
        },
      });
    }
    categoryMap[cat.name] = existing;
  }
  console.log(`Ensured ${Object.keys(categoryMap).length} categories.`);

  // 4. Budgets
  const budgetDefs = [
    { catName: 'Food & Dining', limit: 10000 },
    { catName: 'Shopping', limit: 10000 },
    { catName: 'Transport', limit: 5000 },
    { catName: 'Entertainment', limit: 5000 },
    { catName: 'Bills & Utilities', limit: 8000 },
  ];

  const existingBudgets = await prisma.budgets.findMany({ where: { user_id: user.id } });
  if (existingBudgets.length === 0) {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    for (const b of budgetDefs) {
      const cat = categoryMap[b.catName];
      if (cat) {
        await prisma.budgets.create({
          data: {
            user_id: user.id,
            category_id: cat.id,
            amount_limit: b.limit,
            period: 'monthly',
            start_date: firstDay,
            end_date: lastDay,
          },
        });
      }
    }
    console.log(`Created ${budgetDefs.length} initial budgets.`);
  }

  // 5. Savings Goals
  const goalDefs = [
    { name: 'New Laptop', target: 80000, current: 35000, targetDate: new Date('2026-12-30') },
    { name: 'Vacation Fund', target: 50000, current: 18000, targetDate: new Date('2027-03-15') },
    { name: 'Emergency Fund', target: 100000, current: 65000, targetDate: new Date('2027-06-30') },
  ];

  const existingGoals = await prisma.savings_goals.findMany({ where: { user_id: user.id } });
  if (existingGoals.length === 0) {
    for (const g of goalDefs) {
      await prisma.savings_goals.create({
        data: {
          user_id: user.id,
          goal_name: g.name,
          target_amount: g.target,
          current_amount: g.current,
          target_date: g.targetDate,
        },
      });
    }
    console.log(`Created ${goalDefs.length} savings goals.`);
  }

  // 6. Transactions
  const existingTransactions = await prisma.transactions.findMany({ where: { user_id: user.id } });
  if (existingTransactions.length === 0) {
    const sampleTx = [
      {
        merchant_name: 'Salary Deposit',
        category_name: 'Income',
        amount: 65000,
        transaction_date: new Date('2026-09-01'),
        description: 'Monthly salary from Acme Corp',
      },
      {
        merchant_name: 'Swiggy',
        category_name: 'Food & Dining',
        amount: -450,
        transaction_date: new Date('2026-09-15'),
        description: 'Dinner delivery with friends',
      },
      {
        merchant_name: 'Amazon',
        category_name: 'Shopping',
        amount: -2499,
        transaction_date: new Date('2026-09-14'),
        description: 'Wireless ergonomic keyboard',
      },
      {
        merchant_name: 'Uber',
        category_name: 'Transport',
        amount: -380,
        transaction_date: new Date('2026-09-12'),
        description: 'Ride to city center',
      },
      {
        merchant_name: 'Netflix',
        category_name: 'Entertainment',
        amount: -649,
        transaction_date: new Date('2026-09-10'),
        description: 'Monthly streaming subscription',
      },
      {
        merchant_name: 'Supermarket Groceries',
        category_name: 'Food & Dining',
        amount: -3200,
        transaction_date: new Date('2026-09-08'),
        description: 'Weekly organic groceries',
      },
      {
        merchant_name: 'Electricity Board',
        category_name: 'Bills & Utilities',
        amount: -1850,
        transaction_date: new Date('2026-09-05'),
        description: 'Monthly electricity bill',
      },
      {
        merchant_name: 'Freelance Design',
        category_name: 'Income',
        amount: 15000,
        transaction_date: new Date('2026-09-03'),
        description: 'Consulting milestone payment',
      },
    ];

    for (const tx of sampleTx) {
      const cat = categoryMap[tx.category_name];
      await prisma.transactions.create({
        data: {
          account_id: account.id,
          user_id: user.id,
          category_id: cat ? cat.id : null,
          amount: Math.abs(tx.amount), // store positive amount or according to convention
          transaction_date: tx.transaction_date,
          merchant_name: tx.merchant_name,
          description: tx.description,
          source: tx.amount < 0 ? 'expense' : 'income',
        },
      });
    }
    console.log(`Created ${sampleTx.length} initial transactions.`);
  }

  // 7. Financial Health Scores
  const existingScores = await prisma.financial_health_scores.findMany({ where: { user_id: user.id } });
  if (existingScores.length === 0) {
    await prisma.financial_health_scores.create({
      data: {
        user_id: user.id,
        score: 82.0,
        savings_rate: 43.5,
        budget_adherence: 91.0,
        spending_volatility: 12.3,
      },
    });
    console.log('Created financial health score.');
  }

  // 8. Advisor Conversation
  const existingMsgs = await prisma.advisor_conversations.findMany({ where: { user_id: user.id } });
  if (existingMsgs.length === 0) {
    await prisma.advisor_conversations.create({
      data: {
        user_id: user.id,
        role: 'assistant',
        message: 'Hello! I am your AI Financial Advisor. I can analyze your spending patterns, track your budget utilization, and give you smart financial advice.',
      },
    });
    console.log('Created initial advisor message.');
  }

  console.log('✅ Seeding complete!');
}

main()
  .catch((e) => {
    console.error('Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
