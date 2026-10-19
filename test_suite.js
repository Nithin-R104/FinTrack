async function runTests() {
  const base = 'http://localhost:5000';
  let passed = 0;
  let failed = 0;

  async function check(name, fn) {
    try {
      await fn();
      console.log('✅ PASS:', name);
      passed++;
    } catch (e) {
      console.error('❌ FAIL:', name, e.message);
      failed++;
    }
  }

  // 1. Health
  await check('Health Check Endpoint (GET /api/health)', async () => {
    const res = await fetch(base + '/api/health');
    const data = await res.json();
    if (data.status !== 'healthy' || data.database !== 'connected') {
      throw new Error('Unhealthy status: ' + JSON.stringify(data));
    }
  });

  // 2. Auth Login
  await check('User Authentication (POST /api/auth/login)', async () => {
    const res = await fetch(base + '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'ajitesh@example.com', password: 'password123' })
    });
    const data = await res.json();
    if (!data.user || data.user.email !== 'ajitesh@example.com') {
      throw new Error('Login failed: ' + JSON.stringify(data));
    }
  });

  // 3. Dashboard Summary
  await check('Dashboard Summary Aggregations (GET /api/dashboard/summary)', async () => {
    const res = await fetch(base + '/api/dashboard/summary?user_id=1');
    const data = await res.json();
    if (typeof data.totalBalance !== 'number' || !Array.isArray(data.monthlyCashflow)) {
      throw new Error('Invalid dashboard summary: ' + JSON.stringify(data));
    }
  });

  // 4. Transactions List
  await check('Transactions Listing & Filtering (GET /api/transactions)', async () => {
    const res = await fetch(base + '/api/transactions?user_id=1');
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('Expected transaction array');
    }
  });

  // 5. Transaction CRUD
  let testTxId;
  await check('Create Transaction (POST /api/transactions)', async () => {
    const res = await fetch(base + '/api/transactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: 1,
        merchant_name: 'Test Coffee Roasters',
        amount: 250.00,
        category_name: 'Food & Dining',
        type: 'expense',
        transaction_date: '2026-10-19',
        description: 'Automated Test Transaction'
      })
    });
    const data = await res.json();
    if (!data.id) throw new Error('Creation failed: ' + JSON.stringify(data));
    testTxId = data.id;
  });

  await check('Update Transaction (PUT /api/transactions/:id)', async () => {
    const res = await fetch(base + '/api/transactions/' + testTxId, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ merchant_name: 'Test Coffee Roasters (Updated)', amount: 280.00 })
    });
    const data = await res.json();
    if (data.merchant_name !== 'Test Coffee Roasters (Updated)') throw new Error('Update failed');
  });

  await check('Delete Transaction (DELETE /api/transactions/:id)', async () => {
    const res = await fetch(base + '/api/transactions/' + testTxId, { method: 'DELETE' });
    const data = await res.json();
    if (!data.transaction) throw new Error('Delete failed');
  });

  // 6. Budgets Calculation
  await check('Budgets Utilization Calculation (GET /api/budgets)', async () => {
    const res = await fetch(base + '/api/budgets?user_id=1');
    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) throw new Error('Expected budgets array');
    if (typeof data[0].percentage !== 'number') throw new Error('Expected computed percentage');
  });

  // 7. Savings Goals CRUD
  let testGoalId;
  await check('Savings Goals Lifecycle (POST & DELETE /api/savings-goals)', async () => {
    const res = await fetch(base + '/api/savings-goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: 1,
        goal_name: 'Home Office Desk',
        target_amount: 25000,
        current_amount: 5000,
        target_date: '2027-01-01'
      })
    });
    const data = await res.json();
    if (!data.id) throw new Error('Goal creation failed');
    testGoalId = data.id;

    // Delete
    const delRes = await fetch(base + '/api/savings-goals/' + testGoalId, { method: 'DELETE' });
    const delData = await delRes.json();
    if (!delData.goal) throw new Error('Goal deletion failed');
  });

  // 8. Monthly Reports
  await check('Monthly Analytics & Breakdown (GET /api/reports/monthly)', async () => {
    const res = await fetch(base + '/api/reports/monthly?user_id=1');
    const data = await res.json();
    if (!data.September || !data.September.income) throw new Error('Invalid reports data');
  });

  // 9. AI Advisor Chat
  await check('AI Financial Advisor Chat (POST /api/advisor/chat)', async () => {
    const res = await fetch(base + '/api/advisor/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: 1, message: 'Where am I spending the most?' })
    });
    const data = await res.json();
    if (!data.reply || typeof data.reply !== 'string') throw new Error('Invalid advisor reply');
  });

  // 10. Statement Ingestion / Upload
  await check('Statement CSV Processing & Reconciliation (POST /api/upload)', async () => {
    const csvData = 'Date,Merchant,Amount,Category,Type\n2026-09-20,Test Supermarket,650.00,Food & Dining,expense';
    const res = await fetch(base + '/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: 1, uploadType: 'Bank Statement', csvContent: csvData, fileName: 'test_statement.csv' })
    });
    const data = await res.json();
    if (data.importedCount < 1) throw new Error('Import count failed: ' + JSON.stringify(data));
  });

  console.log('\n=============================================');
  console.log(`TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('=============================================');
  process.exit(failed > 0 ? 1 : 0);
}

runTests();
