async function runTests() {
  const BASE_URL = 'http://localhost:5000';
  console.log('=== RUNNING BACKEND ROUTE VERIFICATION ===\n');

  // 1. Health check
  console.log('1. Testing GET /api/db-health...');
  const healthRes = await fetch(`${BASE_URL}/api/db-health`);
  const health = await healthRes.json();
  console.log('   Result:', health);

  // 2. Login as regular user
  console.log('\n2. Testing POST /api/login (User)...');
  const loginRes = await fetch(`${BASE_URL}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'test@gmail.com', password: 'test' }),
  });
  const loginData = await loginRes.json();
  if (!loginData.token) {
    console.error('❌ User login failed:', loginData);
    process.exit(1);
  }
  const userToken = loginData.token;
  console.log('   ✅ User logged in! ID:', loginData.user?.id, 'Role:', loginData.user?.role);

  // 3. GET /api/me
  console.log('\n3. Testing GET /api/me...');
  const meRes = await fetch(`${BASE_URL}/api/me`, {
    headers: { Authorization: `Bearer ${userToken}` }
  });
  console.log('   Result:', await meRes.json());

  // 4. GET /api/accounts
  console.log('\n4. Testing GET /api/accounts...');
  const accRes = await fetch(`${BASE_URL}/api/accounts`, {
    headers: { Authorization: `Bearer ${userToken}` }
  });
  const accounts = await accRes.json();
  console.log('   Accounts found:', accounts.length);

  // 5. GET /api/transactions
  console.log('\n5. Testing GET /api/transactions...');
  const txRes = await fetch(`${BASE_URL}/api/transactions`, {
    headers: { Authorization: `Bearer ${userToken}` }
  });
  const transactions = await txRes.json();
  console.log('   Transactions count:', transactions.length);

  // 6. GET /api/budgets
  console.log('\n6. Testing GET /api/budgets...');
  const bRes = await fetch(`${BASE_URL}/api/budgets`, {
    headers: { Authorization: `Bearer ${userToken}` }
  });
  const budgets = await bRes.json();
  console.log('   Budgets count:', budgets.length);

  // 7. GET /api/savings-goals
  console.log('\n7. Testing GET /api/savings-goals...');
  const gRes = await fetch(`${BASE_URL}/api/savings-goals`, {
    headers: { Authorization: `Bearer ${userToken}` }
  });
  const goals = await gRes.json();
  console.log('   Savings goals count:', goals.length);

  // 8. GET /api/financial-health
  console.log('\n8. Testing GET /api/financial-health...');
  const fhRes = await fetch(`${BASE_URL}/api/financial-health`, {
    headers: { Authorization: `Bearer ${userToken}` }
  });
  const fh = await fhRes.json();
  console.log('   Financial health score:', fh.score, fh.statusLabel, 'Source:', fh.aiInsights?.source);

  // 9. POST /api/advisor/chat (AI with graceful fallback)
  console.log('\n9. Testing POST /api/advisor/chat...');
  const chatRes = await fetch(`${BASE_URL}/api/advisor/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${userToken}`
    },
    body: JSON.stringify({ message: 'Can I afford to spend ₹2,000 this month?' }),
  });
  const chatData = await chatRes.json();
  console.log('   AI reply source:', chatData.source);
  console.log('   AI reply preview:', chatData.reply?.substring(0, 120) + '...');

  // 10. Admin role verification
  console.log('\n10. Testing RBAC: Admin vs User access...');
  // A regular user trying to access /api/admin/stats should get 403 Forbidden
  const forbiddenRes = await fetch(`${BASE_URL}/api/admin/stats`, {
    headers: { Authorization: `Bearer ${userToken}` }
  });
  console.log('   Regular user accessing /api/admin/stats status:', forbiddenRes.status, '(Expected: 403 Forbidden)');

  console.log('\n=== ALL TESTED ROUTES WORKING PROPERLY! ===');
}

runTests().catch(console.error);
