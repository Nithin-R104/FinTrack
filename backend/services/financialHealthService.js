const prisma = require('../db');
const { generateScoreInsights } = require('./aiService');

/**
 * Helper to get year-month string like '2026-10'
 */
function getMonthKey(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Calculate full verified financial metrics for a specific authenticated user.
 */
async function getUserFinancialContext(userId) {
  const user = await prisma.users.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true },
  });

  if (!user) throw new Error('User not found');

  const [transactions, budgets, accounts, savingsGoals] = await Promise.all([
    prisma.transactions.findMany({
      where: { user_id: userId },
      orderBy: { transaction_date: 'desc' },
      include: { categories: true },
    }),
    prisma.budgets.findMany({
      where: { user_id: userId },
      include: { categories: true },
    }),
    prisma.accounts.findMany({
      where: { user_id: userId },
    }),
    prisma.savings_goals.findMany({
      where: { user_id: userId },
    }),
  ]);

  const now = new Date();
  const currentMonthKey = getMonthKey(now);
  const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonthKey = getMonthKey(prevMonthDate);

  const currentMonthLabel = now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const prevMonthLabel = prevMonthDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  // Separate transactions by month
  const currentMonthTrans = transactions.filter(t => getMonthKey(t.transaction_date) === currentMonthKey);
  const prevMonthTrans = transactions.filter(t => getMonthKey(t.transaction_date) === prevMonthKey);

  // Income and spending calculations
  const monthlyIncome = currentMonthTrans
    .filter(t => Number(t.amount) > 0)
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const monthlySpending = currentMonthTrans
    .filter(t => Number(t.amount) < 0)
    .reduce((sum, t) => sum + Math.abs(Number(t.amount)), 0);

  const netFlow = monthlyIncome - monthlySpending;

  const prevMonthIncome = prevMonthTrans
    .filter(t => Number(t.amount) > 0)
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const prevMonthSpending = prevMonthTrans
    .filter(t => Number(t.amount) < 0)
    .reduce((sum, t) => sum + Math.abs(Number(t.amount)), 0);

  const prevNetFlow = prevMonthIncome - prevMonthSpending;

  // Savings rate
  const savingsRate = monthlyIncome > 0
    ? ((monthlyIncome - monthlySpending) / monthlyIncome) * 100
    : null;

  // Category breakdown
  const categoryTotals = {};
  currentMonthTrans
    .filter(t => Number(t.amount) < 0)
    .forEach(t => {
      const name = t.categories?.name || 'Uncategorized';
      categoryTotals[name] = (categoryTotals[name] || 0) + Math.abs(Number(t.amount));
    });

  const topCategories = Object.entries(categoryTotals)
    .sort((a, b) => b[1] - a[1])
    .map(([name, amount]) => ({
      name,
      amount,
      percentage: monthlySpending > 0 ? Math.round((amount / monthlySpending) * 100) : 0,
    }));

  // Budget adherence
  let budgetAdherenceRate = null;
  const budgetDetails = budgets.map(b => {
    const limit = Number(b.amount_limit);
    const spent = currentMonthTrans
      .filter(t => t.category_id === b.category_id && Number(t.amount) < 0)
      .reduce((sum, t) => sum + Math.abs(Number(t.amount)), 0);

    const usagePercent = limit > 0 ? Math.round((spent / limit) * 100) : 0;
    const isExceeded = spent > limit;
    const isNearLimit = spent >= limit * 0.85 && !isExceeded;

    return {
      id: b.id,
      category: b.categories?.name || 'General',
      limit,
      spent,
      remaining: Math.max(0, limit - spent),
      usagePercent,
      status: isExceeded ? 'Exceeded' : isNearLimit ? 'Near Limit' : 'Within Budget',
      adhered: !isExceeded,
    };
  });

  if (budgets.length > 0) {
    const adheredCount = budgetDetails.filter(b => b.adhered).length;
    budgetAdherenceRate = (adheredCount / budgets.length) * 100;
  }

  // Account balances
  const totalBalance = accounts.reduce((sum, a) => sum + Number(a.balance || 0), 0);

  // Savings goals
  const goalsDetails = savingsGoals.map(g => {
    const target = Number(g.target_amount);
    const current = Number(g.current_amount || 0);
    return {
      id: g.id,
      name: g.goal_name,
      target,
      current,
      progress: target > 0 ? Math.round((current / target) * 100) : 0,
      targetDate: g.target_date,
    };
  });

  // Notable / recurring transactions
  const recurringOrRecent = transactions
    .filter(t => t.is_recurring || Math.abs(Number(t.amount)) >= 1000)
    .slice(0, 5)
    .map(t => ({
      id: t.id,
      merchant: t.merchant_name || t.description || 'Transaction',
      amount: Math.abs(Number(t.amount)),
      category: t.categories?.name || 'Uncategorized',
      date: new Date(t.transaction_date).toLocaleDateString('en-IN'),
      isRecurring: Boolean(t.is_recurring),
    }));

  // Spending volatility across recent months
  const monthlySpendingHistory = [];
  for (let i = 0; i < 6; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const k = getMonthKey(d);
    const spend = transactions
      .filter(t => getMonthKey(t.transaction_date) === k && Number(t.amount) < 0)
      .reduce((s, t) => s + Math.abs(Number(t.amount)), 0);
    monthlySpendingHistory.push(spend);
  }

  // Standard deviation of spending across months with recorded spending
  const activeMonths = monthlySpendingHistory.filter(s => s > 0);
  let spendingVolatility = 0;
  if (activeMonths.length >= 2) {
    const mean = activeMonths.reduce((a, b) => a + b, 0) / activeMonths.length;
    const variance = activeMonths.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / activeMonths.length;
    const stdDev = Math.sqrt(variance);
    // Coefficient of variation (percentage) capped at 100
    spendingVolatility = mean > 0 ? Math.min(100, Math.round((stdDev / mean) * 100)) : 0;
  }

  return {
    user,
    userName: user.name,
    currentMonthLabel,
    prevMonthLabel,
    currentMonthKey,
    transactionsCount: transactions.length,
    currentMonthTransCount: currentMonthTrans.length,
    monthlyIncome,
    monthlySpending,
    netFlow,
    prevMonthIncome,
    prevMonthSpending,
    prevNetFlow,
    savingsRate,
    spendingChangeAmount: monthlySpending - prevMonthSpending,
    spendingChangePercent: prevMonthSpending > 0
      ? Math.round(((monthlySpending - prevMonthSpending) / prevMonthSpending) * 100)
      : null,
    categoryTotals,
    topCategories,
    budgets: budgetDetails,
    budgetAdherenceRate,
    budgetSummary: budgetDetails.length
      ? budgetDetails.map(b => `${b.category}: ₹${b.spent.toLocaleString('en-IN')} of ₹${b.limit.toLocaleString('en-IN')}`).join(', ')
      : null,
    accounts,
    totalBalance,
    savingsGoals: goalsDetails,
    recurringOrRecent,
    spendingVolatility,
  };
}

/**
 * Deterministic Financial Health Score Calculation (0-100)
 */
function calculateDeterministicScore(context) {
  const {
    transactionsCount,
    monthlyIncome,
    monthlySpending,
    netFlow,
    savingsRate,
    budgetAdherenceRate,
    budgets,
    spendingVolatility,
    totalBalance,
  } = context;

  // Handle zero / insufficient data gracefully
  if (transactionsCount === 0) {
    return {
      score: 50,
      statusLabel: 'Provisional',
      isProvisional: true,
      provisionalReason: 'No transactions recorded yet.',
      breakdown: { savingsScore: 15, budgetScore: 15, volatilityScore: 10, cushionScore: 10 },
    };
  }

  const isProvisional = transactionsCount < 3;

  // 1. Savings Rate & Cash Flow Component (Max 35 points)
  let savingsScore = 0;
  if (monthlyIncome > 0 && savingsRate !== null) {
    if (savingsRate >= 40) savingsScore = 35;
    else if (savingsRate >= 30) savingsScore = 30 + ((savingsRate - 30) / 10) * 5;
    else if (savingsRate >= 20) savingsScore = 24 + ((savingsRate - 20) / 10) * 6;
    else if (savingsRate >= 10) savingsScore = 16 + ((savingsRate - 10) / 10) * 8;
    else if (savingsRate >= 0) savingsScore = 8 + (savingsRate / 10) * 8;
    else {
      // Spending exceeds income
      const deficitRatio = Math.min(1, Math.abs(netFlow) / monthlyIncome);
      savingsScore = Math.max(0, 8 - deficitRatio * 8);
    }
  } else {
    // No income recorded (e.g. only expenses tracked)
    // Neutral baseline: do not unfairly penalize
    savingsScore = 20;
  }

  // 2. Budget Adherence Component (Max 25 points)
  let budgetScore = 0;
  if (budgets && budgets.length > 0 && budgetAdherenceRate !== null) {
    budgetScore = (budgetAdherenceRate / 100) * 25;
  } else {
    // Missing budgets are NOT a negative indicator per requirement
    budgetScore = 18;
  }

  // 3. Spending Consistency & Volatility Component (Max 20 points)
  // Low volatility = high consistency
  let volatilityScore = 0;
  if (spendingVolatility === 0) {
    volatilityScore = 17; // Neutral good for single-month or consistent spending
  } else if (spendingVolatility <= 20) {
    volatilityScore = 20;
  } else if (spendingVolatility <= 40) {
    volatilityScore = 16;
  } else if (spendingVolatility <= 70) {
    volatilityScore = 12;
  } else {
    volatilityScore = 8;
  }

  // 4. Reserve Cushion & Net Flow Health (Max 20 points)
  let cushionScore = 0;
  if (netFlow > 0) cushionScore += 10;
  else if (netFlow === 0) cushionScore += 6;
  else cushionScore += 2;

  if (totalBalance > 0 && monthlySpending > 0) {
    const cushionMonths = totalBalance / monthlySpending;
    if (cushionMonths >= 2) cushionScore += 10;
    else if (cushionMonths >= 1) cushionScore += 7;
    else cushionScore += 4;
  } else if (totalBalance > 0) {
    cushionScore += 8;
  } else {
    // Neutral baseline for new/untracked accounts
    cushionScore += 6;
  }

  const rawScore = savingsScore + budgetScore + volatilityScore + cushionScore;
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));

  let statusLabel = 'Fair';
  if (isProvisional) statusLabel = 'Provisional';
  else if (score >= 80) statusLabel = 'Excellent';
  else if (score >= 65) statusLabel = 'Good';
  else if (score >= 50) statusLabel = 'Fair';
  else statusLabel = 'Needs Attention';

  return {
    score,
    statusLabel,
    isProvisional,
    breakdown: {
      savingsScore: Math.round(savingsScore),
      budgetScore: Math.round(budgetScore),
      volatilityScore: Math.round(volatilityScore),
      cushionScore: Math.round(cushionScore),
    },
  };
}

/**
 * Fetch or compute the financial health score, save record, and generate AI insights.
 */
async function getFinancialHealthScore(userId, forceRecalculate = false) {
  const context = await getUserFinancialContext(userId);
  const scoring = calculateDeterministicScore(context);

  // Retrieve previous score for comparison
  const previousRecord = await prisma.financial_health_scores.findFirst({
    where: { user_id: userId },
    orderBy: { calculated_at: 'desc' },
  });

  const previousScore = previousRecord ? Number(previousRecord.score) : null;
  const scoreDelta = previousScore !== null ? Math.round(scoring.score - previousScore) : null;

  // Persist score to financial_health_scores if forceRecalculate, or if no score today
  let shouldPersist = forceRecalculate;
  if (!shouldPersist && (!previousRecord || !isSameDay(previousRecord.calculated_at, new Date()))) {
    shouldPersist = true;
  }

  if (shouldPersist) {
    try {
      await prisma.financial_health_scores.create({
        data: {
          user_id: userId,
          score: scoring.score,
          savings_rate: context.savingsRate !== null ? Number(context.savingsRate.toFixed(2)) : null,
          budget_adherence: context.budgetAdherenceRate !== null ? Number(context.budgetAdherenceRate.toFixed(2)) : null,
          spending_volatility: Number(context.spendingVolatility.toFixed(2)),
          calculated_at: new Date(),
        },
      });
    } catch (saveErr) {
      console.warn(`[financialHealthService] Could not save score: ${saveErr.message}`);
    }
  }

  // Generate AI explanations and recommendations using Phi-4-mini
  const insights = await generateScoreInsights({
    score: scoring.score,
    statusLabel: scoring.statusLabel,
    isProvisional: scoring.isProvisional,
    totalIncome: context.monthlyIncome,
    totalExpenses: context.monthlySpending,
    netFlow: context.netFlow,
    savingsRate: context.savingsRate,
    budgetAdherence: context.budgetAdherenceRate,
    accountBalance: context.totalBalance,
    topCategories: context.topCategories,
    budgetSummary: context.budgetSummary,
  });

  return {
    score: scoring.score,
    statusLabel: scoring.statusLabel,
    isProvisional: scoring.isProvisional,
    provisionalReason: scoring.provisionalReason || null,
    previousScore,
    scoreDelta,
    breakdown: scoring.breakdown,
    metrics: {
      monthlyIncome: context.monthlyIncome,
      monthlySpending: context.monthlySpending,
      netFlow: context.netFlow,
      savingsRate: context.savingsRate,
      budgetAdherenceRate: context.budgetAdherenceRate,
      spendingVolatility: context.spendingVolatility,
      totalBalance: context.totalBalance,
      topCategories: context.topCategories,
      activeBudgetsCount: context.budgets.length,
      currentMonthLabel: context.currentMonthLabel,
    },
    insights: {
      summary: insights.summary,
      positiveHabits: insights.positive_habits,
      areasForImprovement: insights.areas_for_improvement,
      recommendations: insights.recommendations,
      source: insights.source,
      warning: insights.warning || null,
    },
  };
}

function isSameDay(date1, date2) {
  if (!date1 || !date2) return false;
  const d1 = new Date(date1);
  const d2 = new Date(date2);
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
}

module.exports = {
  getUserFinancialContext,
  calculateDeterministicScore,
  getFinancialHealthScore,
};
