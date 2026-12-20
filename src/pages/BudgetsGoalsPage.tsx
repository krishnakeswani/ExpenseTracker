import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Edit2, Plus, Save, Target, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState } from '../components/common/EmptyState';
import { Modal } from '../components/common/Modal';
import { useFinance } from '../context/FinanceContext';
import { useToast } from '../context/ToastContext';
import { EXPENSE_CATEGORIES, SavingsGoal } from '../types';
import { formatCurrency, formatDate, getCurrencySymbol, getCurrentMonthKey, toISODate } from '../utils/format';

export const BudgetsGoalsPage: React.FC = () => {
  const { data, currency, updateBudgets, addGoal, updateGoal, deleteGoal, addTransaction } =
    useFinance();
  const { showToast } = useToast();

  const [monthlyLimit, setMonthlyLimit] = useState(String(data.budgets.monthlyLimit));
  const [categoryLimits, setCategoryLimits] = useState<Record<string, string>>({});

  // Goal modal state
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalSaved, setGoalSaved] = useState('');
  const [goalDate, setGoalDate] = useState(toISODate(new Date()));
  const [deleteGoalTarget, setDeleteGoalTarget] = useState<SavingsGoal | null>(null);
  const [addSavingsGoal, setAddSavingsGoal] = useState<SavingsGoal | null>(null);
  const [addSavingsAmount, setAddSavingsAmount] = useState('');
  const [addingSavings, setAddingSavings] = useState(false);

  useEffect(() => {
    setMonthlyLimit(String(data.budgets.monthlyLimit));
    const map: Record<string, string> = {};
    for (const cat of EXPENSE_CATEGORIES) {
      map[cat] = String(data.budgets.categoryLimits[cat] ?? 0);
    }
    setCategoryLimits(map);
  }, [data.budgets]);

  const monthKey = getCurrentMonthKey();

  const monthlySpendByCat = useMemo(() => {
    const totals: Record<string, number> = {};
    let overall = 0;
    for (const tx of data.transactions) {
      if (tx.type === 'expense' && tx.date.startsWith(monthKey)) {
        overall += tx.amount;
        totals[tx.category] = (totals[tx.category] ?? 0) + tx.amount;
      }
    }
    return { overall, totals };
  }, [data.transactions, monthKey]);

  const handleSaveBudgets = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextMonthly = Math.max(0, Number(monthlyLimit) || 0);
    const nextCats: Record<string, number> = {};
    for (const cat of EXPENSE_CATEGORIES) {
      const val = Number(categoryLimits[cat]);
      if (Number.isFinite(val) && val > 0) {
        nextCats[cat] = val;
      }
    }
    try {
      await updateBudgets({ monthlyLimit: nextMonthly, categoryLimits: nextCats });
      showToast('Budgets updated successfully.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save budgets.', 'error');
    }
  };

  const openAddGoal = () => {
    setEditingGoal(null);
    setGoalName('');
    setGoalTarget('');
    setGoalSaved('0');
    setGoalDate(toISODate(new Date()));
    setGoalModalOpen(true);
  };

  const openEditGoal = (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setGoalName(goal.name);
    setGoalTarget(String(goal.targetAmount));
    setGoalSaved(String(goal.savedAmount));
    setGoalDate(goal.targetDate);
    setGoalModalOpen(true);
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const targetAmount = Number(goalTarget);
    const savedAmount = Math.max(0, Number(goalSaved) || 0);
    if (!goalName.trim() || !Number.isFinite(targetAmount) || targetAmount <= 0) {
      showToast('Please enter a valid goal name and target amount.', 'error');
      return;
    }

    const payload = {
      name: goalName.trim(),
      targetAmount,
      savedAmount,
      targetDate: goalDate,
    };

    if (editingGoal) {
      updateGoal(editingGoal.id, payload);
      showToast('Savings goal updated.');
    } else {
      addGoal(payload);
      showToast('Savings goal created.');
    }
    setGoalModalOpen(false);
  };

  const handleAddSavings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addSavingsGoal) return;
    const deposit = Number(addSavingsAmount);
    if (!Number.isFinite(deposit) || deposit <= 0) {
      showToast('Please enter a valid amount greater than 0.', 'error');
      return;
    }

    try {
      setAddingSavings(true);
      const nextSaved = Math.round((addSavingsGoal.savedAmount + deposit) * 100) / 100;
      await Promise.all([
        updateGoal(addSavingsGoal.id, {
          name: addSavingsGoal.name,
          targetAmount: addSavingsGoal.targetAmount,
          savedAmount: nextSaved,
          targetDate: addSavingsGoal.targetDate,
        }),
        addTransaction({
          title: `Savings: ${addSavingsGoal.name}`,
          amount: deposit,
          type: 'expense',
          category: 'Savings',
          paymentMethod: 'Bank Transfer',
          date: toISODate(new Date()),
          notes: 'Transferred to savings goal',
        }),
      ]);
      showToast(
        `Added ${formatCurrency(deposit, currency)} to "${addSavingsGoal.name}" and deducted from monthly budget.`
      );
      setAddSavingsGoal(null);
      setAddSavingsAmount('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to add savings.', 'error');
    } finally {
      setAddingSavings(false);
    }
  };

  const overallLimit = data.budgets.monthlyLimit || 0;
  const overallPct = overallLimit > 0 ? Math.round((monthlySpendByCat.overall / overallLimit) * 100) : 0;

  const getStatusBadge = (pct: number) => {
    if (pct >= 100) {
      return {
        bar: 'bg-rose-500',
        text: 'text-rose-600 dark:text-rose-400',
        label: 'Over Budget',
        icon: <AlertTriangle className="h-3.5 w-3.5" />,
      };
    }
    if (pct >= 80) {
      return {
        bar: 'bg-amber-500',
        text: 'text-amber-600 dark:text-amber-400',
        label: 'Near Limit',
        icon: <AlertTriangle className="h-3.5 w-3.5" />,
      };
    }
    return {
      bar: 'bg-emerald-500',
      text: 'text-emerald-600 dark:text-emerald-400',
      label: 'On Track',
      icon: <CheckCircle2 className="h-3.5 w-3.5" />,
    };
  };

  const overallStatus = getStatusBadge(overallPct);

  return (
    <div className="space-y-6">
      {/* Overall & Category Budgets */}
      <form
        onSubmit={handleSaveBudgets}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Monthly & Category Budgets
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Alerts trigger at 80% (amber) and 100% (red) of your limit.
            </p>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <Save className="h-4 w-4" />
            Save Budgets
          </button>
        </div>

        {/* Overall Monthly Budget */}
        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Overall Monthly Budget ({getCurrencySymbol(currency)})
              </label>
              <div className="mt-1.5 flex items-center gap-3">
                <input
                  type="number"
                  min="0"
                  value={monthlyLimit}
                  onChange={(e) => setMonthlyLimit(e.target.value)}
                  className="w-44 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                <span className="text-sm text-slate-600 dark:text-slate-300">
                  Spent: <strong>{formatCurrency(monthlySpendByCat.overall, currency)}</strong>
                </span>
              </div>
            </div>
            <div className={`inline-flex items-center gap-1.5 text-xs font-semibold ${overallStatus.text}`}>
              {overallStatus.icon}
              <span>
                {overallStatus.label} ({overallPct}%)
              </span>
            </div>
          </div>

          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <div
              className={`h-full rounded-full transition-all ${overallStatus.bar}`}
              style={{ width: `${Math.min(100, overallPct)}%` }}
            />
          </div>
        </div>

        {/* Category Budgets Grid */}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {EXPENSE_CATEGORIES.map((cat) => {
            const limitNum = Number(categoryLimits[cat]) || 0;
            const spent = monthlySpendByCat.totals[cat] ?? 0;
            const pct = limitNum > 0 ? Math.round((spent / limitNum) * 100) : 0;
            const status = getStatusBadge(pct);

            return (
              <div
                key={cat}
                className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {cat}
                  </span>
                  {limitNum > 0 && (
                    <span className={`inline-flex items-center gap-1 text-xs font-semibold ${status.text}`}>
                      {pct}%
                    </span>
                  )}
                </div>

                <div className="mt-2 flex items-center gap-2">
                  <span className="text-xs text-slate-500 dark:text-slate-400">Limit:</span>
                  <input
                    type="number"
                    min="0"
                    value={categoryLimits[cat] ?? '0'}
                    onChange={(e) =>
                      setCategoryLimits((prev) => ({ ...prev, [cat]: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>

                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all ${limitNum > 0 ? status.bar : 'bg-slate-300 dark:bg-slate-700'}`}
                    style={{ width: `${limitNum > 0 ? Math.min(100, pct) : 0}%` }}
                  />
                </div>

                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  {formatCurrency(spent, currency)} spent
                  {limitNum > 0 ? ` of ${formatCurrency(limitNum, currency)}` : ' (no limit set)'}
                </p>
              </div>
            );
          })}
        </div>
      </form>

      {/* Savings Goals */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Savings Goals
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Track progress toward your milestones.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddGoal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            New Goal
          </button>
        </div>

        {data.goals.length === 0 ? (
          <EmptyState
            icon={<Target className="h-6 w-6" />}
            title="No savings goals yet"
            description="Create a savings goal for an emergency fund, vacation, or major purchase."
            actionLabel="Create Goal"
            onAction={openAddGoal}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {data.goals.map((goal) => {
              const pct =
                goal.targetAmount > 0
                  ? Math.min(100, Math.round((goal.savedAmount / goal.targetAmount) * 100))
                  : 0;
              return (
                <div
                  key={goal.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                          {goal.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          Target: {formatDate(goal.targetDate)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditGoal(goal)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                          aria-label={`Edit ${goal.name}`}
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteGoalTarget(goal)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                          aria-label={`Delete ${goal.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 flex items-baseline justify-between text-sm">
                      <span className="font-bold text-indigo-600 dark:text-indigo-400">
                        {formatCurrency(goal.savedAmount, currency)}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        of {formatCurrency(goal.targetAmount, currency)} ({pct}%)
                      </span>
                    </div>

                    <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setAddSavingsGoal(goal);
                      setAddSavingsAmount('');
                    }}
                    className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-800/60 dark:bg-indigo-950/40 dark:text-indigo-300 dark:hover:bg-indigo-900/50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Savings Amount
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add/Edit Goal Modal */}
      <Modal
        isOpen={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title={editingGoal ? 'Edit Savings Goal' : 'New Savings Goal'}
      >
        <form onSubmit={handleSaveGoal} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Goal Name
            </label>
            <input
              type="text"
              value={goalName}
              onChange={(e) => setGoalName(e.target.value)}
              placeholder="e.g., Emergency Fund"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Target ({getCurrencySymbol(currency)})
              </label>
              <input
                type="number"
                min="1"
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Saved So Far ({getCurrencySymbol(currency)})
              </label>
              <input
                type="number"
                min="0"
                value={goalSaved}
                onChange={(e) => setGoalSaved(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Target Date
            </label>
            <input
              type="date"
              value={goalDate}
              onChange={(e) => setGoalDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setGoalModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              {editingGoal ? 'Save Goal' : 'Create Goal'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Savings Amount Modal */}
      <Modal
        isOpen={!!addSavingsGoal}
        onClose={() => setAddSavingsGoal(null)}
        title="Add Savings Amount"
        subtitle={
          addSavingsGoal
            ? `Current saved for "${addSavingsGoal.name}": ${formatCurrency(addSavingsGoal.savedAmount, currency)}`
            : undefined
        }
        maxWidthClass="max-w-sm"
      >
        <form onSubmit={handleAddSavings} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Amount to Add ({getCurrencySymbol(currency)})
            </label>
            <input
              type="number"
              min="1"
              step="0.01"
              autoFocus
              value={addSavingsAmount}
              onChange={(e) => setAddSavingsAmount(e.target.value)}
              placeholder="e.g., 500"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={() => setAddSavingsGoal(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={addingSavings}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {addingSavings ? 'Adding...' : 'Add to Savings'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteGoalTarget}
        onClose={() => setDeleteGoalTarget(null)}
        onConfirm={() => {
          if (deleteGoalTarget) {
            deleteGoal(deleteGoalTarget.id);
            showToast('Savings goal deleted.', 'info');
          }
        }}
        title="Delete Savings Goal"
        description={`Remove "${deleteGoalTarget?.name}" from your savings goals?`}
        confirmLabel="Delete"
      />
    </div>
  );
};
