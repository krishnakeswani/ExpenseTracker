import React, { useMemo, useState } from 'react';
import { CalendarClock, Check, Edit2, Plus, Repeat, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState } from '../components/common/EmptyState';
import { Modal } from '../components/common/Modal';
import { useFinance } from '../context/FinanceContext';
import { useToast } from '../context/ToastContext';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  PaymentMethod,
  RecurringFrequency,
  RecurringItem,
  TransactionType,
} from '../types';
import { daysUntil, formatCurrency, formatDate, getCurrencySymbol, toISODate } from '../utils/format';

export const RecurringPage: React.FC = () => {
  const {
    data,
    currency,
    addRecurring,
    updateRecurring,
    deleteRecurring,
    addTransaction,
  } = useFinance();
  const { showToast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RecurringItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RecurringItem | null>(null);

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [category, setCategory] = useState<string>('Bills');
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');
  const [nextDueDate, setNextDueDate] = useState(toISODate(new Date()));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [active, setActive] = useState(true);

  const sortedItems = useMemo(
    () => [...data.recurring].sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate)),
    [data.recurring]
  );

  const dueSoonItems = useMemo(
    () =>
      sortedItems.filter((item) => {
        if (!item.active || item.type !== 'expense') return false;
        const diff = daysUntil(item.nextDueDate);
        return diff <= 7;
      }),
    [sortedItems]
  );

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setAmount('');
    setType('expense');
    setCategory('Bills');
    setFrequency('monthly');
    setNextDueDate(toISODate(new Date()));
    setPaymentMethod('UPI');
    setActive(true);
    setModalOpen(true);
  };

  const openEdit = (item: RecurringItem) => {
    setEditing(item);
    setTitle(item.title);
    setAmount(String(item.amount));
    setType(item.type);
    setCategory(item.category);
    setFrequency(item.frequency);
    setNextDueDate(item.nextDueDate);
    setPaymentMethod(item.paymentMethod);
    setActive(item.active);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = Number(amount);
    if (!title.trim() || !Number.isFinite(numAmount) || numAmount <= 0) {
      showToast('Please enter a valid title and amount.', 'error');
      return;
    }

    const payload = {
      title: title.trim(),
      amount: numAmount,
      type,
      category,
      frequency,
      nextDueDate,
      paymentMethod,
      active,
    };

    if (editing) {
      updateRecurring(editing.id, payload);
      showToast('Recurring item updated.');
    } else {
      addRecurring(payload);
      showToast('Recurring item added.');
    }
    setModalOpen(false);
  };

  const handleLogNow = (item: RecurringItem) => {
    addTransaction({
      title: item.title,
      amount: item.amount,
      type: item.type,
      category: item.category,
      paymentMethod: item.paymentMethod,
      date: toISODate(new Date()),
      notes: `Logged from ${item.frequency} recurring schedule`,
    });

    const [y, m, d] = item.nextDueDate.split('-').map(Number);
    const nextDate = new Date(y, m - 1, d);
    if (item.frequency === 'monthly') {
      nextDate.setMonth(nextDate.getMonth() + 1);
    } else {
      nextDate.setFullYear(nextDate.getFullYear() + 1);
    }

    updateRecurring(item.id, {
      title: item.title,
      amount: item.amount,
      type: item.type,
      category: item.category,
      frequency: item.frequency,
      nextDueDate: toISODate(nextDate),
      paymentMethod: item.paymentMethod,
      active: item.active,
    });
    showToast(`Recorded "${item.title}" and advanced next due date.`);
  };

  const categories = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  return (
    <div className="space-y-6">
      {/* Upcoming 7-Day Bills Banner */}
      {dueSoonItems.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-5 dark:border-amber-800/60 dark:bg-amber-950/30">
          <div className="flex items-center gap-2.5 text-amber-800 dark:text-amber-300">
            <CalendarClock className="h-5 w-5" />
            <h2 className="text-sm font-semibold">
              Upcoming Bills Due Within 7 Days ({dueSoonItems.length})
            </h2>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {dueSoonItems.map((item) => {
              const diff = daysUntil(item.nextDueDate);
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-xl border border-amber-200/80 bg-white px-4 py-3 dark:border-amber-800/40 dark:bg-slate-900"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.title}
                    </p>
                    <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                      {diff < 0
                        ? `Overdue by ${Math.abs(diff)}d`
                        : diff === 0
                          ? 'Due today'
                          : `Due in ${diff} day${diff === 1 ? '' : 's'}`}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-rose-600 dark:text-rose-400">
                    {formatCurrency(item.amount, currency)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Recurring List */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Recurring Bills &amp; Budget
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Manage monthly/yearly subscriptions, rent, utilities, and allowance schedules.
            </p>
          </div>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Add Recurring
          </button>
        </div>

        {sortedItems.length === 0 ? (
          <EmptyState
            icon={<Repeat className="h-6 w-6" />}
            title="No recurring items"
            description="Add recurring bills, subscriptions, or salary to stay ahead of due dates."
            actionLabel="Add Recurring Item"
            onAction={openAdd}
          />
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {sortedItems.map((item) => {
              const diff = daysUntil(item.nextDueDate);
              const isDueSoon = item.active && item.type === 'expense' && diff <= 7;

              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-1 last:pb-1"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {item.title}
                      </p>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {item.frequency}
                      </span>
                      {isDueSoon && (
                        <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                          Due Soon
                        </span>
                      )}
                      {!item.active && (
                        <span className="rounded-md bg-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                          Paused
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {item.category} • {item.paymentMethod} • Next due:{' '}
                      <strong>{formatDate(item.nextDueDate)}</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`text-sm font-bold ${
                        item.type === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {item.type === 'income' ? '+' : '-'}
                      {formatCurrency(item.amount, currency)}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleLogNow(item)}
                      title="Record transaction now and advance due date"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                      Log Now
                    </button>

                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                      aria-label={`Edit ${item.title}`}
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                      aria-label={`Delete ${item.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Recurring Item' : 'Add Recurring Item'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => {
                setType('expense');
                setCategory(EXPENSE_CATEGORIES[0]);
              }}
              className={`rounded-lg py-2 text-sm font-semibold transition ${
                type === 'expense'
                  ? 'bg-white text-rose-600 shadow-sm dark:bg-slate-900 dark:text-rose-400'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Recurring Expense
            </button>
            <button
              type="button"
              onClick={() => {
                setType('income');
                setCategory(INCOME_CATEGORIES[0]);
              }}
              className={`rounded-lg py-2 text-sm font-semibold transition ${
                type === 'income'
                  ? 'bg-white text-emerald-600 shadow-sm dark:bg-slate-900 dark:text-emerald-400'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Recurring Budget
            </button>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Hostel Wi-Fi or Monthly Budget"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Amount ({getCurrencySymbol(currency)})
              </label>
              <input
                type="number"
                min="1"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Frequency
              </label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as RecurringFrequency)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Next Due Date
              </label>
              <input
                type="date"
                value={nextDueDate}
                onChange={(e) => setNextDueDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end pb-2">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                Schedule Active
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              {editing ? 'Save Changes' : 'Add Recurring'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteRecurring(deleteTarget.id);
            showToast('Recurring item deleted.', 'info');
          }
        }}
        title="Delete Recurring Item"
        description={`Remove "${deleteTarget?.title}" from recurring schedules?`}
        confirmLabel="Delete"
      />
    </div>
  );
};
