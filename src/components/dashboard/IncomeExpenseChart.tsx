import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CurrencyCode } from '../../types';
import { MonthlyChartDatum } from '../../utils/calculations';
import { formatCurrency } from '../../utils/format';

interface IncomeExpenseChartProps {
  data: MonthlyChartDatum[];
  currency: CurrencyCode;
}

export const IncomeExpenseChart: React.FC<IncomeExpenseChartProps> = ({ data, currency }) => {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Budget vs. Expenses
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          6-month budget &amp; spending comparison
        </p>
      </div>

      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
            <XAxis
              dataKey="month"
              tick={{ fill: '#64748b', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#64748b', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(val: number) =>
                val >= 1000 ? `${Math.round(val / 1000)}k` : String(val)
              }
            />
            <Tooltip
              formatter={(value: number) => formatCurrency(value, currency)}
              itemStyle={{ color: '#facc15', fontWeight: 600 }}
              labelStyle={{ color: '#facc15', fontWeight: 600 }}
              contentStyle={{
                borderRadius: '12px',
                border: '1px solid rgba(148, 163, 184, 0.25)',
                backgroundColor: 'rgba(15, 23, 42, 0.94)',
                color: '#facc15',
                fontSize: '12px',
              }}
            />
            <Legend wrapperStyle={{ fontSize: '12px' }} />
            <Bar dataKey="income" name="Budget" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={32} />
            <Bar
              dataKey="expense"
              name="Expenses"
              fill="#f43f5e"
              radius={[6, 6, 0, 0]}
              maxBarSize={32}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
