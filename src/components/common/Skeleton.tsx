import React from 'react';

export const CardSkeleton: React.FC<{ className?: string }> = ({ className = 'h-32' }) => (
  <div
    className={`animate-pulse rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 ${className}`}
  >
    <div className="h-3.5 w-24 rounded bg-slate-200 dark:bg-slate-800" />
    <div className="mt-4 h-7 w-36 rounded bg-slate-200 dark:bg-slate-800" />
    <div className="mt-3 h-3 w-20 rounded bg-slate-100 dark:bg-slate-800/70" />
  </div>
);

export const DashboardSkeleton: React.FC = () => (
  <div className="space-y-6">
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <CardSkeleton />
      <CardSkeleton />
      <CardSkeleton />
      <CardSkeleton />
    </div>
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <CardSkeleton className="h-80 lg:col-span-2" />
      <CardSkeleton className="h-80" />
    </div>
    <CardSkeleton className="h-64" />
  </div>
);
