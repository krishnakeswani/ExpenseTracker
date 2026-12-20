import { supabase } from '../lib/supabase';
import {
  AppBackup,
  BudgetConfig,
  CurrencyCode,
  PaymentMethod,
  RecurringFrequency,
  RecurringItem,
  SavingsGoal,
  Transaction,
  TransactionType,
  UserFinanceData,
} from '../types';
import { isValidBackup } from './storage';

const DEFAULT_BUDGETS: BudgetConfig = {
  monthlyLimit: 50000,
  categoryLimits: {},
};

export function createEmptyFinanceData(): UserFinanceData {
  return {
    transactions: [],
    budgets: DEFAULT_BUDGETS,
    goals: [],
    recurring: [],
    settings: {
      currency: 'INR',
      theme: 'light',
    },
  };
}

interface TransactionRow {
  id: string;
  user_id: string;
  title: string;
  amount: number | string;
  type: TransactionType;
  category: string;
  payment_method: PaymentMethod;
  date: string;
  notes: string | null;
  created_at: string;
}

interface GoalRow {
  id: string;
  user_id: string;
  name: string;
  target_amount: number | string;
  saved_amount: number | string;
  target_date: string;
}

interface RecurringRow {
  id: string;
  user_id: string;
  title: string;
  amount: number | string;
  type: TransactionType;
  category: string;
  frequency: RecurringFrequency;
  next_due_date: string;
  payment_method: PaymentMethod;
  active: boolean;
}

function mapTransaction(row: TransactionRow): Transaction {
  return {
    id: row.id,
    title: row.title,
    amount: Number(row.amount),
    type: row.type,
    category: row.category,
    paymentMethod: row.payment_method,
    date: row.date,
    notes: row.notes ?? undefined,
    createdAt: row.created_at,
  };
}

function mapGoal(row: GoalRow): SavingsGoal {
  return {
    id: row.id,
    name: row.name,
    targetAmount: Number(row.target_amount),
    savedAmount: Number(row.saved_amount),
    targetDate: row.target_date,
  };
}

function mapRecurring(row: RecurringRow): RecurringItem {
  return {
    id: row.id,
    title: row.title,
    amount: Number(row.amount),
    type: row.type,
    category: row.category,
    frequency: row.frequency,
    nextDueDate: row.next_due_date,
    paymentMethod: row.payment_method,
    active: row.active,
  };
}

export async function fetchUserFinanceData(userId: string): Promise<UserFinanceData> {
  const [txRes, budgetRes, goalsRes, recRes, profileRes] = await Promise.all([
    supabase
      .from('transactions')
      .select('id, user_id, title, amount, type, category, payment_method, date, notes, created_at')
      .eq('user_id', userId)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('budgets')
      .select('monthly_limit, category_limits')
      .eq('user_id', userId)
      .maybeSingle(),
    supabase
      .from('savings_goals')
      .select('id, user_id, name, target_amount, saved_amount, target_date')
      .eq('user_id', userId)
      .order('created_at', { ascending: true }),
    supabase
      .from('recurring_items')
      .select('id, user_id, title, amount, type, category, frequency, next_due_date, payment_method, active')
      .eq('user_id', userId)
      .order('next_due_date', { ascending: true }),
    supabase
      .from('profiles')
      .select('currency, theme')
      .eq('id', userId)
      .maybeSingle(),
  ]);

  if (txRes.error) throw new Error(txRes.error.message);
  if (budgetRes.error) throw new Error(budgetRes.error.message);
  if (goalsRes.error) throw new Error(goalsRes.error.message);
  if (recRes.error) throw new Error(recRes.error.message);

  let budgets: BudgetConfig = DEFAULT_BUDGETS;
  if (budgetRes.data) {
    budgets = {
      monthlyLimit: Number(budgetRes.data.monthly_limit),
      categoryLimits: (budgetRes.data.category_limits as Record<string, number>) ?? {},
    };
  } else {
    await supabase.from('budgets').upsert({
      user_id: userId,
      monthly_limit: DEFAULT_BUDGETS.monthlyLimit,
      category_limits: DEFAULT_BUDGETS.categoryLimits,
    });
  }

  return {
    transactions: (txRes.data as TransactionRow[]).map(mapTransaction),
    budgets,
    goals: (goalsRes.data as GoalRow[]).map(mapGoal),
    recurring: (recRes.data as RecurringRow[]).map(mapRecurring),
    settings: {
      currency: (profileRes.data?.currency as CurrencyCode) ?? 'INR',
      theme: (profileRes.data?.theme as 'light' | 'dark') ?? 'light',
    },
  };
}

export async function insertTransaction(
  userId: string,
  tx: Omit<Transaction, 'id' | 'createdAt'>
): Promise<Transaction> {
  const { data, error } = await supabase
    .from('transactions')
    .insert({
      user_id: userId,
      title: tx.title,
      amount: tx.amount,
      type: tx.type,
      category: tx.category,
      payment_method: tx.paymentMethod,
      date: tx.date,
      notes: tx.notes ?? null,
    })
    .select('id, user_id, title, amount, type, category, payment_method, date, notes, created_at')
    .single();

  if (error) throw new Error(error.message);
  return mapTransaction(data as TransactionRow);
}

export async function updateTransactionRow(
  userId: string,
  id: string,
  updates: Omit<Transaction, 'id' | 'createdAt'>
): Promise<Transaction> {
  const { data, error } = await supabase
    .from('transactions')
    .update({
      title: updates.title,
      amount: updates.amount,
      type: updates.type,
      category: updates.category,
      payment_method: updates.paymentMethod,
      date: updates.date,
      notes: updates.notes ?? null,
    })
    .eq('id', id)
    .eq('user_id', userId)
    .select('id, user_id, title, amount, type, category, payment_method, date, notes, created_at')
    .single();

  if (error) throw new Error(error.message);
  return mapTransaction(data as TransactionRow);
}

export async function deleteTransactionRow(userId: string, id: string): Promise<void> {
  const { error } = await supabase
    .from('transactions')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw new Error(error.message);
}

export async function upsertBudgets(userId: string, budgets: BudgetConfig): Promise<void> {
  const { error } = await supabase.from('budgets').upsert({
    user_id: userId,
    monthly_limit: budgets.monthlyLimit,
    category_limits: budgets.categoryLimits,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}

export async function insertGoal(
  userId: string,
  goal: Omit<SavingsGoal, 'id'>
): Promise<SavingsGoal> {
  const { data, error } = await supabase
    .from('savings_goals')
    .insert({
      user_id: userId,
      name: goal.name,
      target_amount: goal.targetAmount,
      saved_amount: goal.savedAmount,
      target_date: goal.targetDate,
    })
    .select('id, user_id, name, target_amount, saved_amount, target_date')
    .single();

  if (error) throw new Error(error.message);
  return mapGoal(data as GoalRow);
}

export async function updateGoalRow(
  userId: string,
  id: string,
  updates: Omit<SavingsGoal, 'id'>
): Promise<SavingsGoal> {
  const { data, error } = await supabase
    .from('savings_goals')
    .update({
      name: updates.name,
      target_amount: updates.targetAmount,
      saved_amount: updates.savedAmount,
      target_date: updates.targetDate,
    })
    .eq('id', id)
    .eq('user_id', userId)
    .select('id, user_id, name, target_amount, saved_amount, target_date')
    .single();

  if (error) throw new Error(error.message);
  return mapGoal(data as GoalRow);
}

export async function deleteGoalRow(userId: string, id: string): Promise<void> {
  const { error } = await supabase
    .from('savings_goals')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw new Error(error.message);
}

export async function insertRecurring(
  userId: string,
  item: Omit<RecurringItem, 'id'>
): Promise<RecurringItem> {
  const { data, error } = await supabase
    .from('recurring_items')
    .insert({
      user_id: userId,
      title: item.title,
      amount: item.amount,
      type: item.type,
      category: item.category,
      frequency: item.frequency,
      next_due_date: item.nextDueDate,
      payment_method: item.paymentMethod,
      active: item.active,
    })
    .select('id, user_id, title, amount, type, category, frequency, next_due_date, payment_method, active')
    .single();

  if (error) throw new Error(error.message);
  return mapRecurring(data as RecurringRow);
}

export async function updateRecurringRow(
  userId: string,
  id: string,
  updates: Omit<RecurringItem, 'id'>
): Promise<RecurringItem> {
  const { data, error } = await supabase
    .from('recurring_items')
    .update({
      title: updates.title,
      amount: updates.amount,
      type: updates.type,
      category: updates.category,
      frequency: updates.frequency,
      next_due_date: updates.nextDueDate,
      payment_method: updates.paymentMethod,
      active: updates.active,
    })
    .eq('id', id)
    .eq('user_id', userId)
    .select('id, user_id, title, amount, type, category, frequency, next_due_date, payment_method, active')
    .single();

  if (error) throw new Error(error.message);
  return mapRecurring(data as RecurringRow);
}

export async function deleteRecurringRow(userId: string, id: string): Promise<void> {
  const { error } = await supabase
    .from('recurring_items')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw new Error(error.message);
}

export async function updateProfileCurrency(userId: string, currency: CurrencyCode): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .upsert({ id: userId, currency, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
}

export function createBackupPayload(data: UserFinanceData): AppBackup {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    data,
  };
}

export async function restoreBackupToSupabase(
  userId: string,
  rawJson: string
): Promise<UserFinanceData> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Invalid JSON file.');
  }

  if (!isValidBackup(parsed)) {
    throw new Error('Backup file structure is invalid or corrupted.');
  }

  const imported = parsed.data;

  // Replace existing user data in Supabase
  await Promise.all([
    supabase.from('transactions').delete().eq('user_id', userId),
    supabase.from('savings_goals').delete().eq('user_id', userId),
    supabase.from('recurring_items').delete().eq('user_id', userId),
  ]);

  if (imported.transactions.length > 0) {
    const { error } = await supabase.from('transactions').insert(
      imported.transactions.map((t) => ({
        user_id: userId,
        title: t.title,
        amount: t.amount,
        type: t.type,
        category: t.category,
        payment_method: t.paymentMethod,
        date: t.date,
        notes: t.notes ?? null,
      }))
    );
    if (error) throw new Error(error.message);
  }

  if (imported.goals.length > 0) {
    const { error } = await supabase.from('savings_goals').insert(
      imported.goals.map((g) => ({
        user_id: userId,
        name: g.name,
        target_amount: g.targetAmount,
        saved_amount: g.savedAmount,
        target_date: g.targetDate,
      }))
    );
    if (error) throw new Error(error.message);
  }

  if (imported.recurring.length > 0) {
    const { error } = await supabase.from('recurring_items').insert(
      imported.recurring.map((r) => ({
        user_id: userId,
        title: r.title,
        amount: r.amount,
        type: r.type,
        category: r.category,
        frequency: r.frequency,
        next_due_date: r.nextDueDate,
        payment_method: r.paymentMethod,
        active: r.active,
      }))
    );
    if (error) throw new Error(error.message);
  }

  await upsertBudgets(userId, imported.budgets);
  await updateProfileCurrency(userId, imported.settings.currency);

  return fetchUserFinanceData(userId);
}
