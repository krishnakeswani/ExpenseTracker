import { AppBackup, UserFinanceData } from '../types';

export const STORAGE_KEYS = {
  USERS: 'ledgerflow_users',
  SESSION: 'ledgerflow_session',
  THEME: 'ledgerflow_theme',
  DATA_PREFIX: 'ledgerflow_data_',
} as const;

export function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStorage<T>(key: string, value: T): void {
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function removeStorage(key: string): void {
  window.localStorage.removeItem(key);
}

export function getUserDataKey(userId: string): string {
  return `${STORAGE_KEYS.DATA_PREFIX}${userId}`;
}

export function isValidBackup(payload: unknown): payload is AppBackup {
  if (!payload || typeof payload !== 'object') return false;
  const candidate = payload as Partial<AppBackup>;
  if (!candidate.data || typeof candidate.data !== 'object') return false;
  const data = candidate.data as Partial<UserFinanceData>;
  return (
    Array.isArray(data.transactions) &&
    !!data.budgets &&
    typeof data.budgets.monthlyLimit === 'number' &&
    Array.isArray(data.goals) &&
    Array.isArray(data.recurring) &&
    !!data.settings
  );
}
