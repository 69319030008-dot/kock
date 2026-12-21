import {
  BarChart3,
  LayoutDashboard,
  ListOrdered,
  Moon,
  Plus,
  Settings,
  Sun,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import { AppView, CurrencyCode, ThemeMode } from '../types';
import { formatCurrency } from '../utils/format';

interface SidebarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onAddTransaction: () => void;
  netBalance: number;
  currency: CurrencyCode;
  theme: ThemeMode;
  onToggleTheme: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string; icon: typeof LayoutDashboard }> = [
  { id: AppView.OVERVIEW, label: 'ภาพรวม', icon: LayoutDashboard },
  { id: AppView.TRANSACTIONS, label: 'รายการทั้งหมด', icon: ListOrdered },
  { id: AppView.ANALYTICS, label: 'สรุปวิเคราะห์', icon: BarChart3 },
  { id: AppView.BUDGETS, label: 'งบประมาณ', icon: Target },
  { id: AppView.SETTINGS, label: 'ตั้งค่า', icon: Settings },
];

export function Sidebar({
  activeView,
  onSelectView,
  onAddTransaction,
  netBalance,
  currency,
  theme,
  onToggleTheme,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (view: AppView) => {
    onSelectView(view);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      {/* Brand header */}
      <div className="flex items-center justify-between px-6 h-16 border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600 text-white shrink-0">
            <Wallet className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
            เก็บตังค์
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
          aria-label="ปิดเมนู"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary action */}
      <div className="px-4 pt-5 pb-3">
        <button
          type="button"
          onClick={() => {
            onAddTransaction();
            onCloseMobile();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 active:scale-[0.99] transition-all cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>เพิ่มรายการใหม่</span>
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto" aria-label="เมนูหลัก">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-teal-50 text-teal-700 dark:bg-teal-500/10 dark:text-teal-300'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive ? 'text-teal-600 dark:text-teal-400' : 'text-slate-400 dark:text-slate-500'
                }`}
                aria-hidden="true"
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Balance Summary + Theme toggle */}
      <div className="mt-auto border-t border-slate-100 dark:border-slate-800 p-4 space-y-3">
        <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 px-3.5 py-3">
          <div className="text-xs text-slate-500 dark:text-slate-400">ยอดคงเหลือสะสมทั้งหมด</div>
          <div
            className={`mt-1 text-base font-semibold font-num ${
              netBalance >= 0
                ? 'text-slate-900 dark:text-white'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatCurrency(netBalance, currency)}
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <span className="flex items-center gap-2.5">
            {theme === ThemeMode.DARK ? (
              <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-slate-500" aria-hidden="true" />
            )}
            <span>{theme === ThemeMode.DARK ? 'โหมดสว่าง' : 'โหมดมืด'}</span>
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px] transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
