import {
  ArrowLeftRight,
  BarChart3,
  LayoutDashboard,
  PiggyBank,
  Repeat,
  Settings,
} from 'lucide-react';
import React from 'react';

export interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  primaryMobile?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  {
    to: '/',
    label: 'Overview',
    shortLabel: 'Overview',
    icon: LayoutDashboard,
    primaryMobile: true,
  },
  {
    to: '/transactions',
    label: 'Transactions',
    shortLabel: 'Ledger',
    icon: ArrowLeftRight,
    primaryMobile: true,
  },
  {
    to: '/budgets',
    label: 'Budgets & Goals',
    shortLabel: 'Budgets',
    icon: PiggyBank,
    primaryMobile: true,
  },
  {
    to: '/recurring',
    label: 'Recurring Bills',
    shortLabel: 'Bills',
    icon: Repeat,
    primaryMobile: true,
  },
  {
    to: '/reports',
    label: 'Reports & Analytics',
    shortLabel: 'Reports',
    icon: BarChart3,
    primaryMobile: false,
  },
  {
    to: '/settings',
    label: 'Settings',
    shortLabel: 'Settings',
    icon: Settings,
    primaryMobile: false,
  },
];
