import React, { useMemo } from 'react';
import { Flame, Percent, TrendingDown, TrendingUp } from 'lucide-react';
import { IncomeExpenseChart } from '../components/dashboard/IncomeExpenseChart';
import { useFinance } from '../context/FinanceContext';
import {
  getAnalyticsSummary,
  getCategorySpendingData,
  getMonthlyIncomeExpenseData,
} from '../utils/calculations';
import { formatCurrency, getCurrentMonthKey } from '../utils/format';

export const ReportsPage: React.FC = () => {
  const { data, currency } = useFinance();

  const summary = useMemo(() => getAnalyticsSummary(data.transactions), [data.transactions]);
  const monthlyData = useMemo(
    () => getMonthlyIncomeExpenseData(data.transactions, 6),
    [data.transactions]
  );
  const currentMonthCategories = useMemo(
    () => getCategorySpendingData(data.transactions, getCurrentMonthKey()),
    [data.transactions]
  );

  const totalCurrentCatSpend = currentMonthCategories.reduce((s, c) => s + c.value, 0);

  return (
    <div className="space-y-6">
      {/* Top Analytics KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              MoM Expense Change
            </span>
            <TrendingDown className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {summary.expenseChangePercent === null
              ? 'N/A'
              : `${summary.expenseChangePercent > 0 ? '+' : ''}${summary.expenseChangePercent}%`}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            This month: {formatCurrency(summary.currentMonthExpense, currency)} vs last:{' '}
            {formatCurrency(summary.previousMonthExpense, currency)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Highest Category
            </span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {summary.highestCategory ? summary.highestCategory.name : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {summary.highestCategory
              ? `${formatCurrency(summary.highestCategory.amount, currency)} this month`
              : 'No expenses this month'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Avg Daily Spend
            </span>
            <TrendingUp className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">
            {formatCurrency(summary.averageDailySpend, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Month-to-date daily average
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Savings Rate
            </span>
            <Percent className="h-4 w-4 text-emerald-500" />
          </div>
          <p
            className={`mt-3 text-2xl font-bold ${
              summary.savingsRatePercent >= 20
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-amber-600 dark:text-amber-400'
            }`}
          >
            {summary.savingsRatePercent}%
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Of this month&apos;s budget saved
          </p>
        </div>
      </div>

      {/* 6-Month Chart */}
      <IncomeExpenseChart data={monthlyData} currency={currency} />

      {/* Current Month Category Breakdown */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          This Month&apos;s Category Distribution
        </h3>
        <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
          Share of total monthly expenses by category
        </p>

        {currentMonthCategories.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No expenses recorded for the current month yet.
          </p>
        ) : (
          <div className="space-y-3">
            {currentMonthCategories.map((cat) => {
              const pct =
                totalCurrentCatSpend > 0 ? Math.round((cat.value / totalCurrentCatSpend) * 100) : 0;
              return (
                <div key={cat.name}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {cat.name}
                    </span>
                    <span className="text-slate-600 dark:text-slate-400">
                      {formatCurrency(cat.value, currency)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, backgroundColor: cat.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
