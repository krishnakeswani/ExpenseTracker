import React, { useMemo, useState } from 'react';
import { ArrowRight, Edit2, Receipt, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState } from '../components/common/EmptyState';
import { DashboardSkeleton } from '../components/common/Skeleton';
import { CategoryDonutChart } from '../components/dashboard/CategoryDonutChart';
import { IncomeExpenseChart } from '../components/dashboard/IncomeExpenseChart';
import { KpiCards } from '../components/dashboard/KpiCards';
import { useFinance } from '../context/FinanceContext';
import { useToast } from '../context/ToastContext';
import { Transaction } from '../types';
import {
  calculateKpis,
  getCategorySpendingData,
  getMonthlyIncomeExpenseData,
} from '../utils/calculations';
import { formatCurrency, formatDate } from '../utils/format';

export const DashboardPage: React.FC = () => {
  const {
    data,
    currency,
    isHydrating,
    openAddTransaction,
    openEditTransaction,
    deleteTransaction,
    updateBudgets,
  } = useFinance();
  const { showToast } = useToast();
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);

  const kpis = useMemo(
    () => calculateKpis(data.transactions, data.budgets),
    [data.transactions, data.budgets]
  );

  const monthlyData = useMemo(
    () => getMonthlyIncomeExpenseData(data.transactions, 6),
    [data.transactions]
  );

  const categoryData = useMemo(
    () => getCategorySpendingData(data.transactions),
    [data.transactions]
  );

  const recentTransactions = useMemo(
    () =>
      [...data.transactions]
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
        .slice(0, 10),
    [data.transactions]
  );

  const handleUpdateMonthlyBudget = async (nextLimit: number) => {
    try {
      await updateBudgets({
        ...data.budgets,
        monthlyLimit: nextLimit,
      });
      showToast('Monthly budget updated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update budget.', 'error');
    }
  };

  if (isHydrating) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      <KpiCards
        kpis={kpis}
        currency={currency}
        onUpdateMonthlyBudget={handleUpdateMonthlyBudget}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <IncomeExpenseChart data={monthlyData} currency={currency} />
        </div>
        <div>
          <CategoryDonutChart data={categoryData} currency={currency} />
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Recent Transactions
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Your latest 10 ledger entries
            </p>
          </div>
          <Link
            to="/transactions"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
          >
            View All
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recentTransactions.length === 0 ? (
          <EmptyState
            icon={<Receipt className="h-6 w-6" />}
            title="No transactions yet"
            description="Add your first income or expense entry to see your cashflow come alive."
            actionLabel="Add Transaction"
            onAction={openAddTransaction}
          />
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentTransactions.map((tx) => (
              <div
                key={tx.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                    {tx.title}
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {tx.category}
                    </span>
                    <span>{tx.paymentMethod}</span>
                    <span>•</span>
                    <span>{formatDate(tx.date)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`text-sm font-semibold ${
                      tx.type === 'income'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatCurrency(tx.amount, currency)}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditTransaction(tx)}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                      aria-label={`Edit ${tx.title}`}
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(tx)}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                      aria-label={`Delete ${tx.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteTransaction(deleteTarget.id);
            showToast('Transaction deleted.', 'info');
          }
        }}
        title="Delete Transaction"
        description={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete"
      />
    </div>
  );
};
