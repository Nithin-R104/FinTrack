const prisma = require('./db');

async function viewRecords() {
  console.log('\n======================================================');
  console.log('              FINTRACK DATABASE RECORDS               ');
  console.log('======================================================\n');

  // 1. Users
  const users = await prisma.users.findMany();
  console.log(`📌 USERS (${users.length} records):`);
  console.table(users.map(u => ({
    ID: u.id,
    Name: u.name,
    Email: u.email,
    'Created At': u.created_at ? new Date(u.created_at).toLocaleDateString() : 'N/A'
  })));

  // 2. Accounts
  const accounts = await prisma.accounts.findMany();
  console.log(`\n📌 ACCOUNTS (${accounts.length} records):`);
  console.table(accounts.map(a => ({
    ID: a.id,
    'User ID': a.user_id,
    'Account Name': a.account_name,
    Type: a.account_type,
    Balance: `₹${Number(a.balance).toLocaleString('en-IN')}`
  })));

  // 3. Categories
  const categories = await prisma.categories.findMany({ orderBy: { id: 'asc' } });
  console.log(`\n📌 CATEGORIES (${categories.length} records):`);
  console.table(categories.map(c => ({
    ID: c.id,
    Name: c.name,
    Icon: c.icon || 'Tag',
    Color: c.color || '#6366f1'
  })));

  // 4. Transactions
  const txs = await prisma.transactions.findMany({
    orderBy: { transaction_date: 'desc' },
    include: { categories: true }
  });
  console.log(`\n📌 TRANSACTIONS (${txs.length} records):`);
  console.table(txs.map(t => ({
    ID: t.id,
    Date: new Date(t.transaction_date).toLocaleDateString(),
    Merchant: t.merchant_name,
    Category: t.categories ? t.categories.name : 'General',
    Type: t.source ? t.source.toUpperCase() : 'EXPENSE',
    Amount: `₹${Number(t.amount).toLocaleString('en-IN')}`
  })));

  // 5. Budgets
  const budgets = await prisma.budgets.findMany({
    include: { categories: true }
  });
  console.log(`\n📌 BUDGETS (${budgets.length} records):`);
  console.table(budgets.map(b => ({
    ID: b.id,
    Category: b.categories ? b.categories.name : 'All',
    'Monthly Limit': `₹${Number(b.amount_limit).toLocaleString('en-IN')}`,
    Period: b.period || 'monthly'
  })));

  // 6. Savings Goals
  const goals = await prisma.savings_goals.findMany();
  console.log(`\n📌 SAVINGS GOALS (${goals.length} records):`);
  console.table(goals.map(g => ({
    ID: g.id,
    'Goal Name': g.goal_name,
    'Target (₹)': `₹${Number(g.target_amount).toLocaleString('en-IN')}`,
    'Saved (₹)': `₹${Number(g.current_amount || 0).toLocaleString('en-IN')}`,
    'Target Date': g.target_date ? new Date(g.target_date).toLocaleDateString() : 'N/A'
  })));

  // 7. Statements
  const statements = await prisma.statements.findMany();
  console.log(`\n📌 STATEMENT UPLOADS (${statements.length} records):`);
  console.table(statements.map(s => ({
    ID: s.id,
    File: s.file_path,
    Status: s.parse_status,
    'Transaction Count': s.transaction_count,
    Date: s.upload_date ? new Date(s.upload_date).toLocaleDateString() : 'N/A'
  })));

  console.log('\n======================================================');
  process.exit(0);
}

viewRecords().catch(err => {
  console.error('Error fetching database records:', err);
  process.exit(1);
});
