import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createBackupPayload,
  createEmptyFinanceData,
  deleteGoalRow,
  deleteRecurringRow,
  deleteTransactionRow,
  fetchUserFinanceData,
  insertGoal,
  insertRecurring,
  insertTransaction,
  restoreBackupToSupabase,
  updateGoalRow,
  updateProfileCurrency,
  updateRecurringRow,
  updateTransactionRow,
  upsertBudgets,
} from '../services/financeService';
import {
  BudgetConfig,
  CurrencyCode,
  RecurringItem,
  SavingsGoal,
  Transaction,
  UserFinanceData,
} from '../types';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

interface FinanceContextValue {
  data: UserFinanceData;
  currency: CurrencyCode;
  isHydrating: boolean;
  txModalOpen: boolean;
  editingTransaction: Transaction | null;
  openAddTransaction: () => void;
  openEditTransaction: (tx: Transaction) => void;
  closeTransactionModal: () => void;
  addTransaction: (tx: Omit<Transaction, 'id' | 'createdAt'>) => Promise<void>;
  updateTransaction: (id: string, updates: Omit<Transaction, 'id' | 'createdAt'>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  updateBudgets: (budgets: BudgetConfig) => Promise<void>;
  addGoal: (goal: Omit<SavingsGoal, 'id'>) => Promise<void>;
  updateGoal: (id: string, updates: Omit<SavingsGoal, 'id'>) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  addRecurring: (item: Omit<RecurringItem, 'id'>) => Promise<void>;
  updateRecurring: (id: string, updates: Omit<RecurringItem, 'id'>) => Promise<void>;
  deleteRecurring: (id: string) => Promise<void>;
  setCurrency: (currency: CurrencyCode) => Promise<void>;
  exportBackupJson: () => string;
  importBackupJson: (rawJson: string) => Promise<void>;
}

const FinanceContext = createContext<FinanceContextValue | undefined>(undefined);

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState<UserFinanceData>(createEmptyFinanceData);
  const [isHydrating, setIsHydrating] = useState(true);
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

  useEffect(() => {
    let active = true;
    if (!user) {
      setData(createEmptyFinanceData());
      setIsHydrating(false);
      return;
    }

    setIsHydrating(true);
    fetchUserFinanceData(user.id)
      .then((loaded) => {
        if (active) setData(loaded);
      })
      .catch((err) => {
        if (active) {
          showToast(
            err instanceof Error ? err.message : 'Failed to load data from Supabase.',
            'error'
          );
        }
      })
      .finally(() => {
        if (active) setIsHydrating(false);
      });

    return () => {
      active = false;
    };
  }, [user, showToast]);

  const openAddTransaction = () => {
    setEditingTransaction(null);
    setTxModalOpen(true);
  };

  const openEditTransaction = (tx: Transaction) => {
    setEditingTransaction(tx);
    setTxModalOpen(true);
  };

  const closeTransactionModal = () => {
    setTxModalOpen(false);
    setEditingTransaction(null);
  };

  const addTransaction = useCallback(
    async (tx: Omit<Transaction, 'id' | 'createdAt'>) => {
      if (!user) return;
      const created = await insertTransaction(user.id, tx);
      setData((prev) => ({ ...prev, transactions: [created, ...prev.transactions] }));
    },
    [user]
  );

  const updateTransaction = useCallback(
    async (id: string, updates: Omit<Transaction, 'id' | 'createdAt'>) => {
      if (!user) return;
      const updated = await updateTransactionRow(user.id, id, updates);
      setData((prev) => ({
        ...prev,
        transactions: prev.transactions.map((t) => (t.id === id ? updated : t)),
      }));
    },
    [user]
  );

  const deleteTransaction = useCallback(
    async (id: string) => {
      if (!user) return;
      await deleteTransactionRow(user.id, id);
      setData((prev) => ({
        ...prev,
        transactions: prev.transactions.filter((t) => t.id !== id),
      }));
    },
    [user]
  );

  const updateBudgets = useCallback(
    async (budgets: BudgetConfig) => {
      if (!user) return;
      await upsertBudgets(user.id, budgets);
      setData((prev) => ({ ...prev, budgets }));
    },
    [user]
  );

  const addGoal = useCallback(
    async (goal: Omit<SavingsGoal, 'id'>) => {
      if (!user) return;
      const created = await insertGoal(user.id, goal);
      setData((prev) => ({ ...prev, goals: [...prev.goals, created] }));
    },
    [user]
  );

  const updateGoal = useCallback(
    async (id: string, updates: Omit<SavingsGoal, 'id'>) => {
      if (!user) return;
      const updated = await updateGoalRow(user.id, id, updates);
      setData((prev) => ({
        ...prev,
        goals: prev.goals.map((g) => (g.id === id ? updated : g)),
      }));
    },
    [user]
  );

  const deleteGoal = useCallback(
    async (id: string) => {
      if (!user) return;
      await deleteGoalRow(user.id, id);
      setData((prev) => ({
        ...prev,
        goals: prev.goals.filter((g) => g.id !== id),
      }));
    },
    [user]
  );

  const addRecurring = useCallback(
    async (item: Omit<RecurringItem, 'id'>) => {
      if (!user) return;
      const created = await insertRecurring(user.id, item);
      setData((prev) => ({ ...prev, recurring: [...prev.recurring, created] }));
    },
    [user]
  );

  const updateRecurring = useCallback(
    async (id: string, updates: Omit<RecurringItem, 'id'>) => {
      if (!user) return;
      const updated = await updateRecurringRow(user.id, id, updates);
      setData((prev) => ({
        ...prev,
        recurring: prev.recurring.map((r) => (r.id === id ? updated : r)),
      }));
    },
    [user]
  );

  const deleteRecurring = useCallback(
    async (id: string) => {
      if (!user) return;
      await deleteRecurringRow(user.id, id);
      setData((prev) => ({
        ...prev,
        recurring: prev.recurring.filter((r) => r.id !== id),
      }));
    },
    [user]
  );

  const setCurrency = useCallback(
    async (currency: CurrencyCode) => {
      if (!user) return;
      await updateProfileCurrency(user.id, currency);
      setData((prev) => ({
        ...prev,
        settings: { ...prev.settings, currency },
      }));
    },
    [user]
  );

  const exportBackupJson = () => JSON.stringify(createBackupPayload(data), null, 2);

  const importBackupJson = useCallback(
    async (rawJson: string) => {
      if (!user) return;
      const restored = await restoreBackupToSupabase(user.id, rawJson);
      setData(restored);
    },
    [user]
  );

  return (
    <FinanceContext.Provider
      value={{
        data,
        currency: data.settings.currency,
        isHydrating,
        txModalOpen,
        editingTransaction,
        openAddTransaction,
        openEditTransaction,
        closeTransactionModal,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        updateBudgets,
        addGoal,
        updateGoal,
        deleteGoal,
        addRecurring,
        updateRecurring,
        deleteRecurring,
        setCurrency,
        exportBackupJson,
        importBackupJson,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
};

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used within FinanceProvider');
  return ctx;
}
