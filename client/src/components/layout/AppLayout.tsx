import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { QuickAddModal } from '@/components/QuickAddModal';
import { cn } from '@/lib/utils';

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('balancehub-sidebar') === '1');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const toggleCollapsed = () => {
    setCollapsed((current) => {
      localStorage.setItem('balancehub-sidebar', current ? '0' : '1');
      return !current;
    });
  };

  return (
    <div className="min-h-screen bg-surface-muted dark:bg-surface-dark">
      <Sidebar
        collapsed={collapsed}
        onToggle={toggleCollapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className={cn('transition-[padding] duration-300', collapsed ? 'lg:pl-[76px]' : 'lg:pl-[248px]')}>
        <Topbar onOpenMobileNav={() => setMobileOpen(true)} onQuickAdd={() => setQuickAddOpen(true)} />
        <main className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:py-8">
          <Outlet />
        </main>
      </div>

      <QuickAddModal open={quickAddOpen} onClose={() => setQuickAddOpen(false)} />
    </div>
  );
}