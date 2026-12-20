import { BudgetConfig, Transaction } from '../types';
import { formatMonthLabel, getCurrentMonthKey } from './format';

export const CATEGORY_COLORS: Record<string, string> = {
  Food: '#10b981',
  Rent: '#6366f1',
  Transport: '#f59e0b',
  Bills: '#06b6d4',
  Entertainment: '#ec4899',
  Shopping: '#8b5cf6',
  Healthcare: '#f43f5e',
  Education: '#3b82f6',
  Savings: '#0ea5e9',
  Other: '#64748b',
};

export interface KpiSummary {
  totalBalance: number;
  totalReceived: number;
  totalSpent: number;
  monthlyIncome: number;
  monthlySpent: number;
  monthlyBudgetLimit: number;
  budgetRemaining: number;
  budgetUsagePercent: number;
}

export function calculateKpis(
  transactions: Transaction[],
  budgets: BudgetConfig,
  monthKey = getCurrentMonthKey()
): KpiSummary {
  let totalReceived = 0;
  let totalSpent = 0;
  let monthlyIncome = 0;
  let monthlySpent = 0;

  for (const tx of transactions) {
    if (tx.type === 'income') {
      totalReceived += tx.amount;
      if (tx.date.startsWith(monthKey)) monthlyIncome += tx.amount;
    } else {
      totalSpent += tx.amount;
      if (tx.date.startsWith(monthKey)) monthlySpent += tx.amount;
    }
  }

  const totalBalance = totalReceived - totalSpent;
  const monthlyBudgetLimit = budgets.monthlyLimit || 0;
  const budgetRemaining = monthlyBudgetLimit - monthlySpent;
  const budgetUsagePercent =
    monthlyBudgetLimit > 0 ? Math.round((monthlySpent / monthlyBudgetLimit) * 100) : 0;

  return {
    totalBalance,
    totalReceived,
    totalSpent,
    monthlyIncome,
    monthlySpent,
    monthlyBudgetLimit,
    budgetRemaining,
    budgetUsagePercent,
  };
}

export interface MonthlyChartDatum {
  monthKey: string;
  month: string;
  income: number;
  expense: number;
}

export function getMonthlyIncomeExpenseData(
  transactions: Transaction[],
  monthsCount = 6
): MonthlyChartDatum[] {
  const now = new Date();
  const keys: string[] = [];
  for (let i = monthsCount - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    keys.push(key);
  }

  const map = new Map<string, { income: number; expense: number }>();
  for (const k of keys) {
    map.set(k, { income: 0, expense: 0 });
  }

  for (const tx of transactions) {
    const mk = tx.date.slice(0, 7);
    const entry = map.get(mk);
    if (entry) {
      if (tx.type === 'income') entry.income += tx.amount;
      else entry.expense += tx.amount;
    }
  }

  return keys.map((k) => {
    const entry = map.get(k)!;
    return {
      monthKey: k,
      month: formatMonthLabel(k),
      income: Math.round(entry.income),
      expense: Math.round(entry.expense),
    };
  });
}

export interface CategoryChartDatum {
  name: string;
  value: number;
  color: string;
}

export function getCategorySpendingData(
  transactions: Transaction[],
  monthKey?: string
): CategoryChartDatum[] {
  const totals = new Map<string, number>();

  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    if (monthKey && !tx.date.startsWith(monthKey)) continue;
    totals.set(tx.category, (totals.get(tx.category) ?? 0) + tx.amount);
  }

  return Array.from(totals.entries())
    .map(([name, value]) => ({
      name,
      value: Math.round(value),
      color: CATEGORY_COLORS[name] ?? '#64748b',
    }))
    .sort((a, b) => b.value - a.value);
}

export interface AnalyticsSummary {
  currentMonthIncome: number;
  currentMonthExpense: number;
  previousMonthIncome: number;
  previousMonthExpense: number;
  expenseChangePercent: number | null;
  incomeChangePercent: number | null;
  highestCategory: { name: string; amount: number } | null;
  averageDailySpend: number;
  savingsRatePercent: number;
}

export function getAnalyticsSummary(transactions: Transaction[]): AnalyticsSummary {
  const now = new Date();
  const currKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;

  let currentMonthIncome = 0;
  let currentMonthExpense = 0;
  let previousMonthIncome = 0;
  let previousMonthExpense = 0;
  const categoryTotals = new Map<string, number>();

  for (const tx of transactions) {
    if (tx.date.startsWith(currKey)) {
      if (tx.type === 'income') currentMonthIncome += tx.amount;
      else {
        currentMonthExpense += tx.amount;
        categoryTotals.set(tx.category, (categoryTotals.get(tx.category) ?? 0) + tx.amount);
      }
    } else if (tx.date.startsWith(prevKey)) {
      if (tx.type === 'income') previousMonthIncome += tx.amount;
      else previousMonthExpense += tx.amount;
    }
  }

  const expenseChangePercent =
    previousMonthExpense > 0
      ? Math.round(((currentMonthExpense - previousMonthExpense) / previousMonthExpense) * 100)
      : null;

  const incomeChangePercent =
    previousMonthIncome > 0
      ? Math.round(((currentMonthIncome - previousMonthIncome) / previousMonthIncome) * 100)
      : null;

  let highestCategory: { name: string; amount: number } | null = null;
  for (const [name, amount] of categoryTotals.entries()) {
    if (!highestCategory || amount > highestCategory.amount) {
      highestCategory = { name, amount };
    }
  }

  const daysElapsed = Math.max(1, now.getDate());
  const averageDailySpend = Math.round(currentMonthExpense / daysElapsed);

  const savingsRatePercent =
    currentMonthIncome > 0
      ? Math.round(((currentMonthIncome - currentMonthExpense) / currentMonthIncome) * 100)
      : 0;

  return {
    currentMonthIncome,
    currentMonthExpense,
    previousMonthIncome,
    previousMonthExpense,
    expenseChangePercent,
    incomeChangePercent,
    highestCategory,
    averageDailySpend,
    savingsRatePercent,
  };
}
