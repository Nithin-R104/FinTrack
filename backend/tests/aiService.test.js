const assert = require('node:assert/strict');
const { once } = require('node:events');
const http = require('node:http');
const { test } = require('node:test');

const context = {
  currentMonthLabel: 'October 2026',
  monthlyIncome: 50000,
  monthlySpending: 30000,
  netFlow: 20000,
  savingsRate: 40,
  totalBalance: 100000,
  topCategories: [],
  budgets: [],
  savingsGoals: [],
  recurringOrRecent: [],
};

const metrics = {
  score: 80,
  statusLabel: 'Excellent',
  totalIncome: 50000,
  totalExpenses: 30000,
  netFlow: 20000,
  savingsRate: 40,
  budgetAdherence: null,
  accountBalance: 100000,
  topCategories: [],
};

test('Ollama connection supports protected tunnels and local servers', async t => {
  for (const apiKey of ['test-tunnel-key', undefined]) {
    const mode = apiKey ? 'authenticated tunnel' : 'local server without a key';
    const server = http.createServer(async (req, res) => {
      res.setHeader('Content-Type', 'application/json');
      const expectedAuthorization = apiKey ? 'Bearer test-tunnel-key' : undefined;
      if (req.headers.authorization !== expectedAuthorization) {
        res.writeHead(401);
        res.end(JSON.stringify({ error: 'Unauthorized' }));
        return;
      }

      if (req.method === 'GET' && req.url === '/api/tags') {
        res.end(JSON.stringify({ models: [{ name: 'phi4-mini:latest' }] }));
        return;
      }

      if (req.method !== 'POST' || req.url !== '/api/chat') {
        res.writeHead(404);
        res.end('{}');
        return;
      }

      let body = '';
      for await (const chunk of req) body += chunk;
      const request = JSON.parse(body);
      const content = request.format === 'json'
        ? JSON.stringify({
          summary: 'Your savings rate is 40%.',
          positive_habits: ['Positive cash flow'],
          areas_for_improvement: ['Set category budgets'],
          recommendations: ['Build an emergency reserve'],
        })
        : 'Your recorded monthly surplus is INR 20,000.';
      res.end(JSON.stringify({ message: { role: 'assistant', content }, done: true }));
    });

    server.listen(0, '127.0.0.1');
    await once(server, 'listening');

    const savedEnv = { ...process.env };
    const servicePath = require.resolve('../services/aiService');
    let service;
    try {
      process.env.OLLAMA_BASE_URL = `http://127.0.0.1:${server.address().port}`;
      process.env.OLLAMA_MODEL = 'phi4-mini:latest';
      if (apiKey) process.env.OLLAMA_API_KEY = apiKey;
      else delete process.env.OLLAMA_API_KEY;
      delete require.cache[servicePath];
      service = require(servicePath);
    } finally {
      process.env = savedEnv;
      delete require.cache[servicePath];
    }

    try {
      await t.test(`${mode}: model status is available`, async () => {
        const status = await service.checkAiStatus();
        assert.equal(status.available, true);
        assert.equal(status.modelLoaded, true);
      });

      await t.test(`${mode}: advisor returns the upstream model response`, async () => {
        const result = await service.chatWithAdvisor({ message: 'What is my surplus?', context });
        assert.equal(result.source, 'phi4-mini');
        assert.equal(result.reply, 'Your recorded monthly surplus is INR 20,000.');
      });

      await t.test(`${mode}: score insights return the upstream model response`, async () => {
        const result = await service.generateScoreInsights(metrics);
        assert.equal(result.source, 'phi4-mini');
        assert.equal(result.summary, 'Your savings rate is 40%.');
        assert.deepEqual(result.recommendations, ['Build an emergency reserve']);
      });
    } finally {
      server.closeAllConnections();
      await new Promise(resolve => server.close(resolve));
    }
  }
});
