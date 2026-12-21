import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Info, Menu, Plus, XCircle } from 'lucide-react';
import { ConfirmDialog } from './components/ConfirmDialog';
import { Sidebar } from './components/Sidebar';
import { TransactionModal } from './components/TransactionModal';
import { DEFAULT_BUDGETS } from './constants/categories';
import {
  AppSettings,
  AppView,
  BudgetMap,
  ThemeMode,
  ToastMessage,
  Transaction,
  TransactionType,
} from './types';
import { generateId, getCurrentMonthKey, getMonthKey } from './utils/format';
import {
  createSampleTransactions,
  loadBudgets,
  loadSettings,
  loadTransactions,
  saveBudgets,
  saveSettings,
  saveTransactions,
} from './utils/storage';
import { AnalyticsView } from './views/AnalyticsView';
import { BudgetsView } from './views/BudgetsView';
import { OverviewView } from './views/OverviewView';
import { SettingsView } from './views/SettingsView';
import { TransactionsView } from './views/TransactionsView';

const VIEW_TITLES: Record<AppView, string> = {
  [AppView.OVERVIEW]: 'ภาพรวมการเงิน',
  [AppView.TRANSACTIONS]: 'รายการทั้งหมด',
  [AppView.ANALYTICS]: 'สรุปและวิเคราะห์',
  [AppView.BUDGETS]: 'งบประมาณรายเดือน',
  [AppView.SETTINGS]: 'ตั้งค่าและข้อมูล',
};

type ConfirmState =
  | { kind: 'delete_tx'; tx: Transaction }
  | { kind: 'restore_sample' }
  | { kind: 'clear_all' }
  | null;

export default function App() {
  const [transactions, setTransactions] = useState<Transaction[]>(() => loadTransactions());
  const [budgets, setBudgets] = useState<BudgetMap>(() => loadBudgets());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());

  const [activeView, setActiveView] = useState<AppView>(AppView.OVERVIEW);
  const [selectedMonth, setSelectedMonth] = useState<string>(() => getCurrentMonthKey());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txModalDefaultType, setTxModalDefaultType] = useState<TransactionType>(
    TransactionType.EXPENSE,
  );
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Persist changes to localStorage
  useEffect(() => {
    saveTransactions(transactions);
  }, [transactions]);

  useEffect(() => {
    saveBudgets(budgets);
  }, [budgets]);

  useEffect(() => {
    saveSettings(settings);
    document.documentElement.classList.toggle('dark', settings.theme === ThemeMode.DARK);
  }, [settings]);

  const notify = useCallback((text: string, variant: ToastMessage['variant'] = 'success') => {
    const id = generateId();
    setToasts((prev) => [...prev.slice(-2), { id, text, variant }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const netBalance = useMemo(() => {
    return transactions.reduce(
      (sum, t) => sum + (t.type === TransactionType.INCOME ? t.amount : -t.amount),
      0,
    );
  }, [transactions]);

  const openAddModal = (type: TransactionType = TransactionType.EXPENSE) => {
    setEditingTx(null);
    setTxModalDefaultType(type);
    setTxModalOpen(true);
  };

  const openEditModal = (tx: Transaction) => {
    setEditingTx(tx);
    setTxModalDefaultType(tx.type);
    setTxModalOpen(true);
  };

  const handleSaveTransaction = (
    data: Omit<Transaction, 'id' | 'createdAt'>,
    existingId?: string,
  ) => {
    if (existingId) {
      setTransactions((prev) =>
        prev.map((t) => (t.id === existingId ? { ...t, ...data } : t)),
      );
      notify('บันทึกการแก้ไขรายการแล้ว');
    } else {
      const next: Transaction = {
        ...data,
        id: generateId(),
        createdAt: new Date().toISOString(),
      };
      setTransactions((prev) => [next, ...prev]);
      setSelectedMonth(getMonthKey(data.date));
      notify(data.type === TransactionType.INCOME ? 'เพิ่มรายรับเรียบร้อยแล้ว' : 'เพิ่มรายจ่ายเรียบร้อยแล้ว');
    }
  };

  const handleConfirmAction = () => {
    if (!confirmState) return;
    if (confirmState.kind === 'delete_tx') {
      setTransactions((prev) => prev.filter((t) => t.id !== confirmState.tx.id));
      notify(`ลบรายการ "${confirmState.tx.title}" แล้ว`);
    } else if (confirmState.kind === 'restore_sample') {
      setTransactions(createSampleTransactions());
      setBudgets({ ...DEFAULT_BUDGETS });
      setSelectedMonth(getCurrentMonthKey());
      notify('โหลดข้อมูลตัวอย่าง 6 เดือนเรียบร้อยแล้ว');
    } else if (confirmState.kind === 'clear_all') {
      setTransactions([]);
      notify('ล้างรายการทั้งหมดเรียบร้อยแล้ว', 'info');
    }
    setConfirmState(null);
  };

  const handleUpdateBudget = (categoryId: string, limit: number) => {
    setBudgets((prev) => ({ ...prev, [categoryId]: limit }));
    notify('อัปเดตงบประมาณเรียบร้อยแล้ว');
  };

  const handleUpdateSettings = (next: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...next }));
  };

  const handleToggleTheme = () => {
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === ThemeMode.DARK ? ThemeMode.LIGHT : ThemeMode.DARK,
    }));
  };

  const handleImportBackup = (data: { transactions: Transaction[]; budgets?: BudgetMap }) => {
    const valid = data.transactions.filter(
      (item) =>
        item &&
        typeof item.title === 'string' &&
        typeof item.amount === 'number' &&
        item.amount > 0 &&
        (item.type === TransactionType.INCOME || item.type === TransactionType.EXPENSE) &&
        typeof item.date === 'string',
    );
    setTransactions(
      valid.map((item) => ({
        ...item,
        id: item.id || generateId(),
        createdAt: item.createdAt || new Date().toISOString(),
      })),
    );
    if (data.budgets) {
      setBudgets({ ...DEFAULT_BUDGETS, ...data.budgets });
    }
    notify(`นำเข้าข้อมูลสำเร็จ ${valid.length} รายการ`);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        onAddTransaction={() => openAddModal(TransactionType.EXPENSE)}
        netBalance={netBalance}
        currency={settings.currency}
        theme={settings.theme}
        onToggleTheme={handleToggleTheme}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="lg:pl-64 flex flex-col min-h-screen">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-lg p-2 -ml-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="เปิดเมนู"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white truncate">
              {VIEW_TITLES[activeView]}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => openAddModal(TransactionType.EXPENSE)}
            className="lg:hidden inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>เพิ่มรายการ</span>
          </button>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {activeView === AppView.OVERVIEW && (
            <OverviewView
              transactions={transactions}
              budgets={budgets}
              selectedMonth={selectedMonth}
              onChangeMonth={setSelectedMonth}
              currency={settings.currency}
              theme={settings.theme}
              onNavigate={setActiveView}
              onAddTransaction={openAddModal}
              onEditTransaction={openEditModal}
              onDeleteTransaction={(tx) => setConfirmState({ kind: 'delete_tx', tx })}
            />
          )}

          {activeView === AppView.TRANSACTIONS && (
            <TransactionsView
              transactions={transactions}
              currency={settings.currency}
              onAddTransaction={openAddModal}
              onEditTransaction={openEditModal}
              onDeleteTransaction={(tx) => setConfirmState({ kind: 'delete_tx', tx })}
              onExported={(count) => notify(`ส่งออกไฟล์ CSV จำนวน ${count} รายการแล้ว`)}
            />
          )}

          {activeView === AppView.ANALYTICS && (
            <AnalyticsView
              transactions={transactions}
              selectedMonth={selectedMonth}
              currency={settings.currency}
              theme={settings.theme}
            />
          )}

          {activeView === AppView.BUDGETS && (
            <BudgetsView
              transactions={transactions}
              budgets={budgets}
              selectedMonth={selectedMonth}
              onChangeMonth={setSelectedMonth}
              currency={settings.currency}
              onUpdateBudget={handleUpdateBudget}
            />
          )}

          {activeView === AppView.SETTINGS && (
            <SettingsView
              settings={settings}
              transactions={transactions}
              budgets={budgets}
              onUpdateSettings={handleUpdateSettings}
              onImportBackup={handleImportBackup}
              onRequestRestoreSample={() => setConfirmState({ kind: 'restore_sample' })}
              onRequestClearAll={() => setConfirmState({ kind: 'clear_all' })}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Add / Edit Transaction Modal */}
      <TransactionModal
        open={txModalOpen}
        editingTransaction={editingTx}
        defaultType={txModalDefaultType}
        currency={settings.currency}
        onClose={() => setTxModalOpen(false)}
        onSave={handleSaveTransaction}
      />

      {/* Confirm Dialog */}
      <ConfirmDialog
        open={confirmState !== null}
        title={
          confirmState?.kind === 'delete_tx'
            ? 'ยืนยันการลบรายการ'
            : confirmState?.kind === 'restore_sample'
              ? 'โหลดข้อมูลตัวอย่าง 6 เดือน?'
              : 'ล้างรายการทั้งหมด?'
        }
        description={
          confirmState?.kind === 'delete_tx'
            ? `ต้องการลบรายการ "${confirmState.tx.title}" ใช่หรือไม่ การดำเนินการนี้ไม่สามารถย้อนกลับได้`
            : confirmState?.kind === 'restore_sample'
              ? 'รายการปัจจุบันทั้งหมดจะถูกแทนที่ด้วยข้อมูลตัวอย่างรายรับ-รายจ่าย 6 เดือนและงบประมาณเริ่มต้น'
              : 'รายการรายรับ-รายจ่ายทั้งหมดจะถูกลบออกจากเบราว์เซอร์ของคุณอย่างถาวร'
        }
        confirmLabel={
          confirmState?.kind === 'delete_tx'
            ? 'ลบรายการ'
            : confirmState?.kind === 'restore_sample'
              ? 'โหลดข้อมูลตัวอย่าง'
              : 'ล้างทั้งหมด'
        }
        danger={confirmState?.kind !== 'restore_sample'}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmState(null)}
      />

      {/* Toast stack */}
      {toasts.length > 0 && (
        <div
          className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-xs w-full pointer-events-none"
          aria-live="polite"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 text-sm font-medium text-slate-900 dark:text-white shadow-lg"
            >
              {toast.variant === 'success' && (
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" aria-hidden="true" />
              )}
              {toast.variant === 'error' && (
                <XCircle className="h-4 w-4 text-rose-500 shrink-0" aria-hidden="true" />
              )}
              {toast.variant === 'info' && (
                <Info className="h-4 w-4 text-teal-500 shrink-0" aria-hidden="true" />
              )}
              <span>{toast.text}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
