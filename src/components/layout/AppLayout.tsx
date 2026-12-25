import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { TransactionModal } from '../transactions/TransactionModal';
import { Header } from './Header';
import { MobileNav } from './MobileNav';
import { Sidebar } from './Sidebar';

export const AppLayout: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header onOpenMobileMenu={() => setMobileDrawerOpen(true)} />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 md:px-6 md:pb-8">
          <Outlet />
        </main>

        <footer className="border-t border-slate-200 px-4 py-4 pb-24 text-center text-xs text-slate-500 md:px-6 md:pb-4 dark:border-slate-800 dark:text-slate-400">
          Made by <span className="font-medium text-slate-700 dark:text-slate-200">Krishna Keswani</span>
        </footer>
      </div>

      <MobileNav drawerOpen={mobileDrawerOpen} onCloseDrawer={() => setMobileDrawerOpen(false)} />
      <TransactionModal />
    </div>
  );
};
