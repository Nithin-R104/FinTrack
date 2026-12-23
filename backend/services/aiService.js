const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'phi4-mini:latest';
const AI_TIMEOUT_MS = Number(process.env.AI_TIMEOUT_MS) || 45000;
const OLLAMA_API_KEY = process.env.OLLAMA_API_KEY?.trim();
const OLLAMA_AUTH_HEADERS = OLLAMA_API_KEY
  ? { Authorization: `Bearer ${OLLAMA_API_KEY}` }
  : {};

const GEMINI_API_KEY = process.env.GEMINI_API_KEY?.trim();
const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
const GEMINI_FALLBACK_MODELS = Array.from(
  new Set([GEMINI_MODEL, 'gemini-3.5-flash-lite', 'gemini-2.5-flash-lite', 'gemini-2.5-flash'])
);
const GEMINI_TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS) || 20000;

/**
 * Call Google Gemini REST API as a cloud AI fallback when Ollama is unreachable.
 */
async function callGemini({ systemInstruction, messages, jsonMode = false, temperature = 0.3, maxOutputTokens = 550 }) {
  if (!GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const contents = messages.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: String(m.content || '') }],
  }));

  const body = {
    systemInstruction: { parts: [{ text: systemInstruction }] },
    contents,
    generationConfig: {
      temperature,
      maxOutputTokens,
      ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
    },
  };

  let lastErr = null;
  for (const modelName of GEMINI_FALLBACK_MODELS) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify(body),
      });
      clearTimeout(timeoutId);

      if (!response.ok) {
        const errText = await response.text().catch(() => '');
        lastErr = new Error(`Gemini (${modelName}) HTTP ${response.status}${errText ? `: ${errText.slice(0, 160)}` : ''}`);
        console.warn(`[aiService] ${lastErr.message}`);
        continue;
      }

      const data = await response.json();
      const text = data.candidates?.[0]?.content?.parts
        ?.map(p => p.text || '')
        .join('')
        .trim();

      if (!text) {
        lastErr = new Error(`Gemini (${modelName}) returned an empty response`);
        continue;
      }

      return { text, model: modelName };
    } catch (err) {
      clearTimeout(timeoutId);
      lastErr = err;
      console.warn(`[aiService] Gemini (${modelName}) error: ${err.message}`);
    }
  }

  throw lastErr || new Error('All Gemini fallback models failed');
}

/**
 * Check if the local Ollama instance and Phi-4-mini model are available.
 */
async function checkAiStatus() {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 4000);

  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/tags`, {
      method: 'GET',
      headers: OLLAMA_AUTH_HEADERS,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      if (GEMINI_API_KEY) {
        return {
          available: true,
          model: GEMINI_MODEL,
          modelLoaded: true,
          provider: 'gemini',
          fallbackActive: true,
        };
      }
      return { available: false, error: `Ollama returned HTTP ${response.status}` };
    }

    const data = await response.json();
    const modelExists = data.models?.some(m => m.name === OLLAMA_MODEL || m.model === OLLAMA_MODEL);

    return {
      available: true,
      model: OLLAMA_MODEL,
      modelLoaded: modelExists,
      provider: 'ollama',
      availableModels: data.models?.map(m => m.name) || [],
    };
  } catch (err) {
    clearTimeout(timeoutId);
    if (GEMINI_API_KEY) {
      return {
        available: true,
        model: GEMINI_MODEL,
        modelLoaded: true,
        provider: 'gemini',
        fallbackActive: true,
      };
    }
    return {
      available: false,
      error: err.name === 'AbortError' ? 'Connection to Ollama timed out' : err.message,
    };
  }
}

/**
 * Generate AI explanation and recommendations for a financial health score.
 */
async function generateScoreInsights(metrics) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

  const prompt = `You are an expert personal financial advisor evaluating an authenticated user's financial health score.
Here are the user's verified financial metrics:
- Overall Financial Health Score: ${metrics.score}/100 (${metrics.statusLabel})
- Monthly Income: ₹${metrics.totalIncome.toLocaleString('en-IN')}
- Monthly Expenses: ₹${metrics.totalExpenses.toLocaleString('en-IN')}
- Monthly Net Cash Flow: ₹${metrics.netFlow.toLocaleString('en-IN')}
- Savings Rate: ${metrics.savingsRate !== null ? `${metrics.savingsRate.toFixed(1)}%` : 'No income recorded'}
- Budget Adherence: ${metrics.budgetAdherence !== null ? `${metrics.budgetAdherence.toFixed(1)}%` : 'No budgets set'}
- Total Account Balance: ₹${metrics.accountBalance.toLocaleString('en-IN')}
- Top Spending Categories: ${metrics.topCategories?.length ? metrics.topCategories.map(c => `${c.name} (₹${c.amount.toLocaleString('en-IN')})`).join(', ') : 'None recorded'}
- Active Budgets: ${metrics.budgetSummary || 'None set'}

Return a valid JSON object ONLY, with these exact keys:
{
  "summary": "2-3 sentences explaining what this score means for this specific user based on the numbers.",
  "positive_habits": ["List 2 to 3 genuine positive financial habits identified from these numbers"],
  "areas_for_improvement": ["List 2 to 3 specific areas where the user can improve"],
  "recommendations": ["List 2 to 3 highly actionable, concrete steps to improve their score and finances"]
}`;

  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...OLLAMA_AUTH_HEADERS },
      signal: controller.signal,
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        messages: [
          {
            role: 'system',
            content: 'You are a professional financial advisor. Return your response as a valid JSON object only. Do not invent financial data or figures not provided.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        format: 'json',
        stream: false,
        options: {
          temperature: 0.2,
          num_predict: 450,
        },
      }),
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Ollama returned status ${response.status}`);
    }

    const data = await response.json();
    const rawContent = data.message?.content || '{}';
    const parsed = JSON.parse(rawContent);

    return {
      summary: parsed.summary || buildFallbackSummary(metrics),
      positive_habits: Array.isArray(parsed.positive_habits) && parsed.positive_habits.length
        ? parsed.positive_habits
        : buildFallbackHabits(metrics),
      areas_for_improvement: Array.isArray(parsed.areas_for_improvement) && parsed.areas_for_improvement.length
        ? parsed.areas_for_improvement
        : buildFallbackImprovements(metrics),
      recommendations: Array.isArray(parsed.recommendations) && parsed.recommendations.length
        ? parsed.recommendations
        : buildFallbackRecommendations(metrics),
      source: 'phi4-mini',
    };
  } catch (err) {
    clearTimeout(timeoutId);
    console.warn(`[aiService] Ollama score insights failed (${err.message}); trying Gemini fallback...`);

    if (GEMINI_API_KEY) {
      try {
        const { text: rawGemini, model: usedModel } = await callGemini({
          systemInstruction: 'You are a professional financial advisor. Return your response as a valid JSON object only. Do not invent financial data or figures not provided.',
          messages: [{ role: 'user', content: prompt }],
          jsonMode: true,
          temperature: 0.2,
          maxOutputTokens: 450,
        });
        const parsed = JSON.parse(rawGemini);
        return {
          summary: parsed.summary || buildFallbackSummary(metrics),
          positive_habits: Array.isArray(parsed.positive_habits) && parsed.positive_habits.length
            ? parsed.positive_habits
            : buildFallbackHabits(metrics),
          areas_for_improvement: Array.isArray(parsed.areas_for_improvement) && parsed.areas_for_improvement.length
            ? parsed.areas_for_improvement
            : buildFallbackImprovements(metrics),
          recommendations: Array.isArray(parsed.recommendations) && parsed.recommendations.length
            ? parsed.recommendations
            : buildFallbackRecommendations(metrics),
          source: usedModel,
        };
      } catch (geminiErr) {
        console.warn(`[aiService] Gemini score insights fallback failed: ${geminiErr.message}`);
      }
    }

    return {
      summary: buildFallbackSummary(metrics),
      positive_habits: buildFallbackHabits(metrics),
      areas_for_improvement: buildFallbackImprovements(metrics),
      recommendations: buildFallbackRecommendations(metrics),
      source: 'rule-based-fallback',
      warning: err.name === 'AbortError' ? 'Model took too long to respond' : 'Local AI currently unavailable',
    };
  }
}

/**
 * Fallback helpers when local AI is unavailable or times out
 */
function buildFallbackSummary(metrics) {
  if (metrics.isProvisional) {
    return `Your financial health score is provisional (${metrics.score}/100) due to limited transaction history. As you log more income and spending, your score will reflect your habits more precisely.`;
  }
  if (metrics.score >= 80) {
    return `Your financial health is strong at ${metrics.score}/100, characterized by solid cash flow, healthy savings habits, and controlled expenditure.`;
  }
  if (metrics.score >= 60) {
    return `Your financial health is moderate at ${metrics.score}/100. You are managing positive cash flow, with good opportunities to optimize spending and boost savings.`;
  }
  return `Your financial health score is ${metrics.score}/100. High spending relative to income or exceeded budgets suggest focusing on cost reduction and building an emergency buffer.`;
}

function buildFallbackHabits(metrics) {
  const habits = [];
  if (metrics.netFlow > 0) habits.push(`Positive monthly net cash flow of ₹${metrics.netFlow.toLocaleString('en-IN')}.`);
  if (metrics.savingsRate !== null && metrics.savingsRate >= 20) habits.push(`Healthy savings rate of ${metrics.savingsRate.toFixed(1)}% of recorded income.`);
  if (metrics.budgetAdherence !== null && metrics.budgetAdherence >= 80) habits.push('Disciplined adherence to allocated category budgets.');
  if (metrics.accountBalance > 0) habits.push(`Active savings buffer with ₹${metrics.accountBalance.toLocaleString('en-IN')} in total account balance.`);
  if (!habits.length) habits.push('Actively tracking finances and recording transactions in FinTrack.');
  return habits.slice(0, 3);
}

function buildFallbackImprovements(metrics) {
  const improvements = [];
  if (metrics.savingsRate !== null && metrics.savingsRate < 15) improvements.push('Low savings rate relative to monthly income; aim for at least 20%.');
  if (metrics.netFlow < 0) improvements.push('Spending currently exceeds income this month.');
  if (metrics.topCategories?.length) improvements.push(`High concentration of spending in ${metrics.topCategories[0].name} (₹${metrics.topCategories[0].amount.toLocaleString('en-IN')}).`);
  if (metrics.budgetAdherence === null) improvements.push('No active budgets configured to monitor category spending limits.');
  if (!improvements.length) improvements.push('Continue building long-term emergency reserves.');
  return improvements.slice(0, 3);
}

function buildFallbackRecommendations(metrics) {
  const recs = [];
  if (metrics.topCategories?.[0]) recs.push(`Set a spending cap on ${metrics.topCategories[0].name} to curtail top category expenses.`);
  if (metrics.budgetAdherence === null) recs.push('Create category budgets under the Budgets tab to track your spending limits.');
  recs.push('Aim to set aside at least 15–20% of monthly income into a dedicated savings goal.');
  return recs.slice(0, 3);
}

/**
 * Handle interactive chat with Phi-4-mini financial advisor.
 */
async function chatWithAdvisor({ message, context, history = [] }) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

  const systemPrompt = `You are FinTrack's Personal AI Financial Advisor, powered locally by Microsoft Phi-4-mini.
You offer practical, data-driven personal financial advice specifically tailored to the logged-in user.

USER'S VERIFIED FINANCIAL SNAPSHOT:
- User Name: ${context.userName || 'User'}
- Current Month: ${context.currentMonthLabel}
- Monthly Income: ₹${(context.monthlyIncome || 0).toLocaleString('en-IN')}
- Monthly Expenses: ₹${(context.monthlySpending || 0).toLocaleString('en-IN')}
- Net Cash Flow: ₹${(context.netFlow || 0).toLocaleString('en-IN')}
- Savings Rate: ${context.savingsRate !== null && context.savingsRate !== undefined ? `${context.savingsRate.toFixed(1)}%` : 'Not available (no income recorded)'}
- Total Account Balance: ₹${(context.totalBalance || 0).toLocaleString('en-IN')}
- Financial Health Score: ${context.healthScore !== undefined ? `${context.healthScore}/100 (${context.healthScoreStatus})` : 'Not yet calculated'}
- Top Spending Categories:
${context.topCategories?.length ? context.topCategories.map(c => `  * ${c.name}: ₹${c.amount.toLocaleString('en-IN')} (${c.percentage}% of spending)`).join('\n') : '  * None recorded this month'}
- Budgets Status:
${context.budgets?.length ? context.budgets.map(b => `  * ${b.category}: Limit ₹${b.limit.toLocaleString('en-IN')}, Spent ₹${b.spent.toLocaleString('en-IN')} (${b.usagePercent}%) - ${b.status}`).join('\n') : '  * No budgets configured'}
- Savings Goals:
${context.savingsGoals?.length ? context.savingsGoals.map(g => `  * ${g.name}: Target ₹${g.target.toLocaleString('en-IN')}, Current ₹${g.current.toLocaleString('en-IN')} (${g.progress}%)`).join('\n') : '  * No savings goals configured'}
- Notable / Recurring Transactions:
${context.recurringOrRecent?.length ? context.recurringOrRecent.map(r => `  * ${r.merchant}: ₹${r.amount.toLocaleString('en-IN')} (${r.category}) on ${r.date}`).join('\n') : '  * None flagged'}

RULES FOR YOUR RESPONSE:
1. Ground your answers strictly in the verified financial data above.
2. DO NOT fabricate or assume transactions, accounts, debts, or investments not listed in the snapshot.
3. If the user asks whether they can afford a purchase (e.g., 'Can I afford ₹5,000?'):
   - Compare the purchase amount against their Monthly Net Cash Flow (₹${(context.netFlow || 0).toLocaleString('en-IN')}) and Total Balance (₹${(context.totalBalance || 0).toLocaleString('en-IN')}).
   - Provide a clear, nuanced verdict (Affordable, Tight, or Risky) explaining the impact on their cash flow and savings.
4. If asked about reducing expenses or saving more, point directly to their highest spending categories (${context.topCategories?.[0]?.name || 'current expenses'}) and suggest concrete budget limits.
5. If requested data is missing (e.g. debt, credit score, missing budget), clearly explain that it is not currently tracked in their FinTrack account instead of making up numbers.
6. For tax, stock investment, or legal questions, provide helpful general principles with a disclaimer to consult certified financial planners.
7. Format your response cleanly using bullet points and bold headers. Keep it concise, helpful, and polite. Always use ₹ (INR) for currency.`;

  // Format past history (limit to last 6 messages to stay well within context limit)
  const formattedHistory = (history || []).slice(-6).map(h => ({
    role: h.role === 'user' ? 'user' : 'assistant',
    content: String(h.content || h.message || ''),
  }));

  const messages = [
    { role: 'system', content: systemPrompt },
    ...formattedHistory,
    { role: 'user', content: message },
  ];

  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...OLLAMA_AUTH_HEADERS },
      signal: controller.signal,
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        messages,
        stream: false,
        options: {
          temperature: 0.3,
          num_predict: 550,
        },
      }),
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Ollama returned status ${response.status}`);
    }

    const data = await response.json();
    const reply = data.message?.content?.trim();

    return {
      reply: reply || 'I was unable to generate a response. Please try again.',
      source: 'phi4-mini',
    };
  } catch (err) {
    clearTimeout(timeoutId);
    console.warn(`[aiService] Ollama chat failed (${err.message}); trying Gemini fallback...`);

    if (GEMINI_API_KEY) {
      try {
        const { text: geminiReply, model: usedModel } = await callGemini({
          systemInstruction: systemPrompt,
          messages: [...formattedHistory, { role: 'user', content: message }],
          jsonMode: false,
          temperature: 0.3,
          maxOutputTokens: 550,
        });
        return {
          reply: geminiReply,
          source: usedModel,
        };
      } catch (geminiErr) {
        console.warn(`[aiService] Gemini chat fallback failed: ${geminiErr.message}`);
      }
    }

    // Generate intelligent fallback response using verified backend data
    const fallbackReply = generateFallbackChatReply(message, context);
    return {
      reply: fallbackReply,
      source: 'fallback',
      warning: err.name === 'AbortError' ? 'AI response timed out' : 'Local AI currently unavailable',
    };
  }
}

/**
 * Intelligent deterministic fallback chat response based on user question
 */
function generateFallbackChatReply(message, context) {
  const text = (message || '').toLowerCase();
  const formatCur = val => `₹${Number(val || 0).toLocaleString('en-IN')}`;

  if (text.includes('afford')) {
    const match = text.match(/[\d,]+/);
    const amount = match ? Number(match[0].replace(/,/g, '')) : null;
    if (amount) {
      const net = context.netFlow || 0;
      const bal = context.totalBalance || 0;
      if (amount <= net && amount <= bal) {
        return `Based on your current month's positive net flow of **${formatCur(net)}** and account balance of **${formatCur(bal)}**, a purchase of **${formatCur(amount)}** appears **affordable** without dipping into your deficit. Ensure it does not crowd out your savings goals.`;
      }
      if (amount <= bal) {
        return `While your total account balance of **${formatCur(bal)}** can cover **${formatCur(amount)}**, your monthly net flow is **${formatCur(net)}**. Making this purchase would reduce your available reserve cushion, so consider whether it is essential.`;
      }
      return `Based on your records, your net cash flow is **${formatCur(net)}** and account balance is **${formatCur(bal)}**. A purchase of **${formatCur(amount)}** exceeds your safe surplus and is currently **not recommended**.`;
    }
  }

  if (text.includes('where') || text.includes('spend') || text.includes('category') || text.includes('most')) {
    if (!context.topCategories?.length) {
      return 'No spending categories have been recorded this month yet. Once you log transactions, I will analyze your top spending areas.';
    }
    const categoriesList = context.topCategories
      .map(c => `• **${c.name}**: ${formatCur(c.amount)} (${c.percentage}% of monthly spending)`)
      .join('\n');
    return `Here is where most of your money went this month (${context.currentMonthLabel}):\n\n${categoriesList}\n\nTotal spending this month is **${formatCur(context.monthlySpending)}**.`;
  }

  if (text.includes('budget')) {
    if (!context.budgets?.length) {
      return 'You do not have any active budgets set up yet. You can create category budgets under the Budgets page to start tracking limits.';
    }
    const budgetList = context.budgets
      .map(b => `• **${b.category}**: ${formatCur(b.spent)} of ${formatCur(b.limit)} (${b.usagePercent}%) — *${b.status}*`)
      .join('\n');
    return `Here is your current budget status:\n\n${budgetList}`;
  }

  if (text.includes('score') || text.includes('health') || text.includes('improve')) {
    return `Your Financial Health Score is currently **${context.healthScore || 'N/A'}/100** (${context.healthScoreStatus || 'Calculated'}).\n\nTo improve your score:\n1. Maintain a savings rate above 20% (currently **${context.savingsRate !== null ? `${context.savingsRate.toFixed(1)}%` : 'N/A'}**).\n2. Stay within category budgets.\n3. Keep your top expense category (${context.topCategories?.[0]?.name || 'discretionary spending'}) under strict limits.`;
  }

  return `Here is your financial summary for **${context.currentMonthLabel}**:\n\n• **Income**: ${formatCur(context.monthlyIncome)}\n• **Spending**: ${formatCur(context.monthlySpending)}\n• **Net Flow**: ${formatCur(context.netFlow)}\n• **Savings Rate**: ${context.savingsRate !== null ? `${context.savingsRate.toFixed(1)}%` : 'No income recorded'}\n• **Total Balance**: ${formatCur(context.totalBalance)}\n\nFeel free to ask specific questions about your spending categories, budgets, or purchase affordability!`;
}

module.exports = {
  checkAiStatus,
  generateScoreInsights,
  chatWithAdvisor,
};
