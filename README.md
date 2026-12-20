# LedgerFlow — Personal Expense Management

A complete, responsive Personal Expense Management web application built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **React Router**, **Lucide Icons**, **Recharts**, and **Supabase** (Postgres + Auth + Row-Level Security).

## Features

- **Supabase Authentication:** Email/password Sign Up, Sign In, and Password Recovery with protected routes.
- **Overview Dashboard:** KPI summary cards (Total Balance, Monthly Budget with progress bar, Total Received, Total Spent), 6-month Income vs. Expenses bar chart, Spending by Category donut chart, and Recent 10 Transactions with quick edit/delete.
- **Transactions Ledger:** Full search, type/category/payment-method/date-range filters, column sorting, CRUD modal, and CSV export.
- **Budgets & Savings Goals:** Overall monthly budget and per-category budgets with 80% (amber) and 100% (red) warning states, plus savings goal trackers.
- **Recurring Bills & Income:** Monthly/yearly recurring schedules, 7-day upcoming due-date highlights, and one-click "Log Now".
- **Reports & Analytics:** Month-over-month comparison, highest spending category, average daily spend, and savings rate (%).
- **Settings:** Profile details, password change, currency selector (`INR ₹`, `USD $`, `EUR €`), Light/Dark mode toggle, and JSON backup export/restore.

## Supabase Backend Setup

This project is connected to Supabase project **`LedgerFlow`** (`zdffkfnbdwfnpjqwdwdh`) with Row-Level Security enabled on all tables (`profiles`, `transactions`, `budgets`, `savings_goals`, `recurring_items`).

Environment variables are configured in `.env` (see `.env.example`):

```env
VITE_SUPABASE_URL=https://zdffkfnbdwfnpjqwdwdh.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=...
```

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the development server:**
   ```bash
   npm run dev
   ```

3. **Build for production:**
   ```bash
   npm run build
   ```
