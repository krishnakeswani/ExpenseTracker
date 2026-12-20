import React, { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Check, Edit2, PiggyBank, Wallet, X } from 'lucide-react';
import { CurrencyCode } from '../../types';
import { KpiSummary } from '../../utils/calculations';
import { formatCurrency } from '../../utils/format';

interface KpiCardsProps {
  kpis: KpiSummary;
  currency: CurrencyCode;
  onUpdateMonthlyBudget?: (nextLimit: number) => Promise<void>;
}

export const KpiCards: React.FC<KpiCardsProps> = ({
  kpis,
  currency,
  onUpdateMonthlyBudget,
}) => {
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState('');
  const [savingBudget, setSavingBudget] = useState(false);

  const startEditing = () => {
    setBudgetInput(String(kpis.monthlyBudgetLimit));
    setEditingBudget(true);
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateMonthlyBudget) return;
    const parsed = Number(budgetInput);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    try {
      setSavingBudget(true);
      await onUpdateMonthlyBudget(Math.round(parsed * 100) / 100);
      setEditingBudget(false);
    } finally {
      setSavingBudget(false);
    }
  };
  const budgetPct = Math.min(100, Math.max(0, kpis.budgetUsagePercent));
  const isOver = kpis.budgetUsagePercent >= 100;
  const isWarn = !isOver && kpis.budgetUsagePercent >= 80;

  const progressBarColor = isOver
    ? 'bg-rose-500'
    : isWarn
      ? 'bg-amber-500'
      : 'bg-emerald-500';

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* Total Balance */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Total Balance
          </span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
            <Wallet className="h-4 w-4" />
          </div>
        </div>
        <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {formatCurrency(kpis.totalBalance, currency)}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Net all-time cashflow
        </p>
      </div>

      {/* Monthly Budget */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Monthly Budget
          </span>
          <div className="flex items-center gap-1.5">
            {onUpdateMonthlyBudget && !editingBudget && (
              <button
                type="button"
                onClick={startEditing}
                title="Edit Monthly Budget"
                aria-label="Edit Monthly Budget"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
              >
                <Edit2 className="h-3.5 w-3.5" />
              </button>
            )}
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                isOver
                  ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400'
                  : isWarn
                    ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400'
                    : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <PiggyBank className="h-4 w-4" />
            </div>
          </div>
        </div>

        {editingBudget ? (
          <form onSubmit={handleSaveBudget} className="mt-3 flex items-center gap-1.5">
            <input
              type="number"
              min="0"
              step="0.01"
              autoFocus
              value={budgetInput}
              onChange={(e) => setBudgetInput(e.target.value)}
              className="w-full rounded-lg border border-indigo-300 bg-white px-2.5 py-1.5 text-sm font-semibold text-slate-900 outline-none focus:border-indigo-500 dark:border-indigo-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <button
              type="submit"
              disabled={savingBudget}
              aria-label="Save Monthly Budget"
              className="rounded-lg bg-indigo-600 p-1.5 text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              <Check className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setEditingBudget(false)}
              aria-label="Cancel editing Monthly Budget"
              className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </form>
        ) : (
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {formatCurrency(kpis.monthlyBudgetLimit, currency)}
            </p>
            <span
              className={`text-xs font-semibold ${
                isOver
                  ? 'text-rose-600 dark:text-rose-400'
                  : isWarn
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {kpis.budgetUsagePercent}% used
            </span>
          </div>
        )}
        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-300 ${progressBarColor}`}
            style={{ width: `${budgetPct}%` }}
          />
        </div>
        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          {kpis.budgetRemaining >= 0
            ? `${formatCurrency(kpis.budgetRemaining, currency)} remaining this month`
            : `${formatCurrency(Math.abs(kpis.budgetRemaining), currency)} over budget`}
        </p>
      </div>

      {/* Total Budget Added */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Budget Added
          </span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <ArrowDownLeft className="h-4 w-4" />
          </div>
        </div>
        <p className="mt-3 text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
          {formatCurrency(kpis.totalReceived, currency)}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {formatCurrency(kpis.monthlyIncome, currency)} this month
        </p>
      </div>

      {/* Total Spent */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Total Spent
          </span>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
            <ArrowUpRight className="h-4 w-4" />
          </div>
        </div>
        <p className="mt-3 text-2xl font-bold tracking-tight text-rose-600 dark:text-rose-400">
          {formatCurrency(kpis.totalSpent, currency)}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {formatCurrency(kpis.monthlySpent, currency)} this month
        </p>
      </div>
    </div>
  );
};
