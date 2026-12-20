export type CurrencyCode = 'INR' | 'USD' | 'EUR';
export type ThemeMode = 'light' | 'dark';
export type TransactionType = 'income' | 'expense';
export type PaymentMethod = 'Cash' | 'UPI' | 'Card' | 'Bank Transfer';
export type RecurringFrequency = 'monthly' | 'yearly';

export const PAYMENT_METHODS: PaymentMethod[] = ['UPI', 'Card', 'Bank Transfer', 'Cash'];

export const EXPENSE_CATEGORIES = [
  'Food',
  'Rent',
  'Transport',
  'Bills',
  'Entertainment',
  'Shopping',
  'Healthcare',
  'Education',
  'Savings',
  'Other',
] as const;

export const INCOME_CATEGORIES = [
  'Monthly Budget',
  'Allowance',
  'Scholarship',
  'Part-Time / Freelance',
  'Gift',
  'Refund',
  'Other',
] as const;

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface Session {
  token: string;
  userId: string;
  expiresAt: string;
}

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  paymentMethod: PaymentMethod;
  date: string; // YYYY-MM-DD
  notes?: string;
  createdAt: string;
}

export interface BudgetConfig {
  monthlyLimit: number;
  categoryLimits: Record<string, number>;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
  targetDate: string; // YYYY-MM-DD
}

export interface RecurringItem {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  frequency: RecurringFrequency;
  nextDueDate: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  active: boolean;
}

export interface UserSettings {
  currency: CurrencyCode;
  theme: ThemeMode;
}

export interface UserFinanceData {
  transactions: Transaction[];
  budgets: BudgetConfig;
  goals: SavingsGoal[];
  recurring: RecurringItem[];
  settings: UserSettings;
}

export interface AppBackup {
  version: number;
  exportedAt: string;
  data: UserFinanceData;
}

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
}
