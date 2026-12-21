import { useMemo } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pencil,
  PiggyBank,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CategoryIcon } from '../components/CategoryIcon';
import { EXPENSE_CATEGORIES, getCategoryMeta, PAYMENT_METHOD_LABELS } from '../constants/categories';
import {
  AppView,
  BudgetMap,
  CurrencyCode,
  ThemeMode,
  Transaction,
  TransactionType,
} from '../types';
import {
  formatCompactNumber,
  formatCurrency,
  formatMonthLabel,
  formatThaiDate,
  getMonthKey,
  shiftMonthKey,
} from '../utils/format';

interface OverviewViewProps {
  transactions: Transaction[];
  budgets: BudgetMap;
  selectedMonth: string;
  onChangeMonth: (monthKey: string) => void;
  currency: CurrencyCode;
  theme: ThemeMode;
  onNavigate: (view: AppView) => void;
  onAddTransaction: (type?: TransactionType) => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (tx: Transaction) => void;
}

function calcPercentDelta(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return ((current - previous) / Math.abs(previous)) * 100;
}

export function OverviewView({
  transactions,
  budgets,
  selectedMonth,
  onChangeMonth,
  currency,
  theme,
  onNavigate,
  onAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
}: OverviewViewProps) {
  const isDark = theme === ThemeMode.DARK;

  const prevMonth = useMemo(() => shiftMonthKey(selectedMonth, -1), [selectedMonth]);

  const monthStats = useMemo(() => {
    const curIncome = transactions
      .filter((t) => getMonthKey(t.date) === selectedMonth && t.type === TransactionType.INCOME)
      .reduce((sum, t) => sum + t.amount, 0);
    const curExpense = transactions
      .filter((t) => getMonthKey(t.date) === selectedMonth && t.type === TransactionType.EXPENSE)
      .reduce((sum, t) => sum + t.amount, 0);

    const prevIncome = transactions
      .filter((t) => getMonthKey(t.date) === prevMonth && t.type === TransactionType.INCOME)
      .reduce((sum, t) => sum + t.amount, 0);
    const prevExpense = transactions
      .filter((t) => getMonthKey(t.date) === prevMonth && t.type === TransactionType.EXPENSE)
      .reduce((sum, t) => sum + t.amount, 0);

    const net = curIncome - curExpense;
    const prevNet = prevIncome - prevExpense;
    const savingsRate = curIncome > 0 ? (net / curIncome) * 100 : null;

    return {
      income: curIncome,
      expense: curExpense,
      net,
      savingsRate,
      incomeDelta: calcPercentDelta(curIncome, prevIncome),
      expenseDelta: calcPercentDelta(curExpense, prevExpense),
      netDelta: calcPercentDelta(net, prevNet),
    };
  }, [transactions, selectedMonth, prevMonth]);

  // 6-month trend ending at selectedMonth
  const cashflowSeries = useMemo(() => {
    const months: string[] = [];
    for (let i = -5; i <= 0; i++) {
      months.push(shiftMonthKey(selectedMonth, i));
    }
    return months.map((mk) => {
      const monthTx = transactions.filter((t) => getMonthKey(t.date) === mk);
      const income = monthTx
        .filter((t) => t.type === TransactionType.INCOME)
        .reduce((s, t) => s + t.amount, 0);
      const expense = monthTx
        .filter((t) => t.type === TransactionType.EXPENSE)
        .reduce((s, t) => s + t.amount, 0);
      return {
        monthKey: mk,
        label: formatMonthLabel(mk, 'short'),
        income,
        expense,
        net: income - expense,
      };
    });
  }, [transactions, selectedMonth]);

  // Expense breakdown for selectedMonth
  const categoryBreakdown = useMemo(() => {
    const totals = new Map<string, number>();
    transactions
      .filter((t) => getMonthKey(t.date) === selectedMonth && t.type === TransactionType.EXPENSE)
      .forEach((t) => {
        totals.set(t.category, (totals.get(t.category) ?? 0) + t.amount);
      });

    const totalExpense = Array.from(totals.values()).reduce((s, v) => s + v, 0);
    return Array.from(totals.entries())
      .map(([catId, amount]) => {
        const meta = getCategoryMeta(catId);
        return {
          id: catId,
          label: meta.label,
          color: meta.color,
          icon: meta.icon,
          amount,
          percent: totalExpense > 0 ? (amount / totalExpense) * 100 : 0,
        };
      })
      .sort((a, b) => b.amount - a.amount);
  }, [transactions, selectedMonth]);

  // Recent transactions for selectedMonth
  const recentTransactions = useMemo(() => {
    return transactions
      .filter((t) => getMonthKey(t.date) === selectedMonth)
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
      .slice(0, 7);
  }, [transactions, selectedMonth]);

  // Top 5 budget items
  const budgetSummary = useMemo(() => {
    const spentMap = new Map<string, number>();
    categoryBreakdown.forEach((item) => spentMap.set(item.id, item.amount));
    return EXPENSE_CATEGORIES.filter((cat) => (budgets[cat.id] ?? 0) > 0)
      .map((cat) => {
        const spent = spentMap.get(cat.id) ?? 0;
        const limit = budgets[cat.id] ?? 0;
        const ratio = limit > 0 ? spent / limit : 0;
        return { ...cat, spent, limit, ratio };
      })
      .sort((a, b) => b.ratio - a.ratio)
      .slice(0, 5);
  }, [categoryBreakdown, budgets]);

  const gridStroke = isDark ? '#1e293b' : '#f1f5f9';
  const tickFill = isDark ? '#94a3b8' : '#64748b';

  const renderDelta = (delta: number | null, invertMeaning = false) => {
    if (delta === null) {
      return <span className="text-xs text-slate-400 dark:text-slate-500">ไม่มีข้อมูลเดือนก่อน</span>;
    }
    const isPositive = delta >= 0;
    const isGood = invertMeaning ? !isPositive : isPositive;
    const Icon = isPositive ? TrendingUp : TrendingDown;
    return (
      <span
        className={`inline-flex items-center gap-1 text-xs font-medium font-num ${
          isGood
            ? 'text-emerald-600 dark:text-emerald-400'
            : 'text-rose-600 dark:text-rose-400'
        }`}
      >
        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        <span>
          {isPositive ? '+' : ''}
          {delta.toFixed(1)}%
        </span>
        <span className="text-slate-400 dark:text-slate-500 font-sans font-normal">เทียบเดือนก่อน</span>
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Month selector & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <button
              type="button"
              onClick={() => onChangeMonth(shiftMonthKey(selectedMonth, -1))}
              className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer rounded-l-lg"
              aria-label="เดือนก่อนหน้า"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[140px] text-center text-sm font-semibold text-slate-900 dark:text-white px-2 whitespace-nowrap">
              {formatMonthLabel(selectedMonth, 'full')}
            </span>
            <button
              type="button"
              onClick={() => onChangeMonth(shiftMonthKey(selectedMonth, 1))}
              className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer rounded-r-lg"
              aria-label="เดือนถัดไป"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => onAddTransaction(TransactionType.INCOME)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
            <span>เพิ่มรายรับ</span>
          </button>
          <button
            type="button"
            onClick={() => onAddTransaction(TransactionType.EXPENSE)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-teal-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>เพิ่มรายจ่าย</span>
          </button>
        </div>
      </div>

      {/* 4-column KPI strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" aria-label="สรุปตัวเลขสำคัญ">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500 dark:text-slate-400">กระแสเงินสดสุทธิ</span>
            <Wallet className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
          </div>
          <div
            className={`mt-3 text-2xl sm:text-[26px] font-bold font-num tracking-tight ${
              monthStats.net >= 0
                ? 'text-slate-900 dark:text-white'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {monthStats.net > 0 ? '+' : ''}
            {formatCurrency(monthStats.net, currency)}
          </div>
          <div className="mt-2">{renderDelta(monthStats.netDelta)}</div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500 dark:text-slate-400">รายรับรวม</span>
            <ArrowDownLeft className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          </div>
          <div className="mt-3 text-2xl sm:text-[26px] font-bold font-num tracking-tight text-emerald-600 dark:text-emerald-400">
            {formatCurrency(monthStats.income, currency)}
          </div>
          <div className="mt-2">{renderDelta(monthStats.incomeDelta)}</div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500 dark:text-slate-400">รายจ่ายรวม</span>
            <ArrowUpRight className="h-4 w-4 text-rose-600 dark:text-rose-400" aria-hidden="true" />
          </div>
          <div className="mt-3 text-2xl sm:text-[26px] font-bold font-num tracking-tight text-rose-600 dark:text-rose-400">
            {formatCurrency(monthStats.expense, currency)}
          </div>
          <div className="mt-2">{renderDelta(monthStats.expenseDelta, true)}</div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-500 dark:text-slate-400">อัตราคงเหลือ / ออม</span>
            <PiggyBank className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
          </div>
          <div className="mt-3 text-2xl sm:text-[26px] font-bold font-num tracking-tight text-slate-900 dark:text-white">
            {monthStats.savingsRate === null ? '—' : `${monthStats.savingsRate.toFixed(1)}%`}
          </div>
          <div className="mt-2 text-xs text-slate-400 dark:text-slate-500">
            {monthStats.income > 0
              ? `คงเหลือจากรายรับ ${formatCurrency(monthStats.net, currency)}`
              : 'ยังไม่มีรายรับในเดือนนี้'}
          </div>
        </div>
      </section>

      {/* Main charts row */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Cashflow Area Chart */}
        <div className="xl:col-span-7 flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                แนวโน้มรายรับ-รายจ่าย 6 เดือนล่าสุด
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                เปรียบเทียบกระแสเงินสดรายเดือนจนถึง {formatMonthLabel(selectedMonth, 'full')}
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" aria-hidden="true" />
                รายรับ
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" aria-hidden="true" />
                รายจ่าย
              </span>
            </div>
          </div>

          <div className="flex-1 min-h-[280px] w-full">
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={cashflowSeries} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: tickFill, fontSize: 12 }}
                  dy={8}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: tickFill, fontSize: 12 }}
                  tickFormatter={(v) => formatCompactNumber(Number(v))}
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload || payload.length === 0) return null;
                    const inc = Number(payload.find((p) => p.dataKey === 'income')?.value ?? 0);
                    const exp = Number(payload.find((p) => p.dataKey === 'expense')?.value ?? 0);
                    return (
                      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 shadow-lg text-xs space-y-1.5">
                        <div className="font-semibold text-slate-900 dark:text-white">{label}</div>
                        <div className="flex items-center justify-between gap-6">
                          <span className="text-emerald-600 dark:text-emerald-400">รายรับ</span>
                          <span className="font-num font-semibold text-slate-900 dark:text-white">
                            {formatCurrency(inc, currency)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-6">
                          <span className="text-rose-600 dark:text-rose-400">รายจ่าย</span>
                          <span className="font-num font-semibold text-slate-900 dark:text-white">
                            {formatCurrency(exp, currency)}
                          </span>
                        </div>
                        <div className="pt-1 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-6">
                          <span className="text-slate-500 dark:text-slate-400">สุทธิ</span>
                          <span
                            className={`font-num font-semibold ${
                              inc - exp >= 0
                                ? 'text-teal-600 dark:text-teal-400'
                                : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {inc - exp > 0 ? '+' : ''}
                            {formatCurrency(inc - exp, currency)}
                          </span>
                        </div>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="income"
                  stroke="#10b981"
                  strokeWidth={2.25}
                  fill="url(#incomeGrad)"
                  activeDot={{ r: 5, strokeWidth: 0, fill: '#10b981' }}
                />
                <Area
                  type="monotone"
                  dataKey="expense"
                  stroke="#f43f5e"
                  strokeWidth={2.25}
                  fill="url(#expenseGrad)"
                  activeDot={{ r: 5, strokeWidth: 0, fill: '#f43f5e' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Expense Breakdown Donut */}
        <div className="xl:col-span-5 flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              สัดส่วนรายจ่ายตามหมวดหมู่
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              ประจำเดือน {formatMonthLabel(selectedMonth, 'full')}
            </p>
          </div>

          {categoryBreakdown.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
              <p className="text-sm text-slate-500 dark:text-slate-400">ยังไม่มีรายจ่ายในเดือนนี้</p>
              <button
                type="button"
                onClick={() => onAddTransaction(TransactionType.EXPENSE)}
                className="mt-3 text-sm font-medium text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
              >
                เพิ่มรายจ่ายแรกของคุณ
              </button>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between gap-4">
              <div className="relative h-[196px] w-full">
                <ResponsiveContainer width="100%" height={196}>
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="amount"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={86}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {categoryBreakdown.map((item) => (
                        <Cell key={item.id} fill={item.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload[0]) return null;
                        const data = payload[0].payload as (typeof categoryBreakdown)[number];
                        return (
                          <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 shadow-lg text-xs">
                            <div className="font-semibold text-slate-900 dark:text-white">{data.label}</div>
                            <div className="font-num text-slate-600 dark:text-slate-300 mt-0.5">
                              {formatCurrency(data.amount, currency)} ({data.percent.toFixed(1)}%)
                            </div>
                          </div>
                        );
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">รายจ่ายรวม</span>
                  <span className="text-base font-bold font-num text-slate-900 dark:text-white">
                    {formatCurrency(monthStats.expense, currency)}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 max-h-[156px] overflow-y-auto pr-1">
                {categoryBreakdown.slice(0, 6).map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-sm gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate text-slate-700 dark:text-slate-300">{item.label}</span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-num text-slate-400 dark:text-slate-500 w-10 text-right">
                        {item.percent.toFixed(0)}%
                      </span>
                      <span className="font-num font-medium text-slate-900 dark:text-white w-20 text-right">
                        {formatCurrency(item.amount, currency)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Bottom row: Recent Transactions & Budget Progress */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Recent transactions */}
        <div className="xl:col-span-7 flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              รายการล่าสุดในเดือนนี้
            </h2>
            <button
              type="button"
              onClick={() => onNavigate(AppView.TRANSACTIONS)}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-600 dark:text-teal-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>ดูทั้งหมด</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                ยังไม่มีรายการรายรับ-รายจ่ายในเดือน {formatMonthLabel(selectedMonth, 'full')}
              </p>
              <button
                type="button"
                onClick={() => onAddTransaction(TransactionType.EXPENSE)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>เพิ่มรายการแรก</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {recentTransactions.map((tx) => {
                const cat = getCategoryMeta(tx.category);
                const isIncome = tx.type === TransactionType.INCOME;
                return (
                  <div
                    key={tx.id}
                    className="group flex items-center justify-between gap-4 px-6 py-3.5 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-white shrink-0"
                        style={{ backgroundColor: cat.color }}
                      >
                        <CategoryIcon name={cat.icon} className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                          {tx.title}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                          <span>{cat.label}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatThaiDate(tx.date)}</span>
                          <span className="hidden sm:inline" aria-hidden="true">·</span>
                          <span className="hidden sm:inline">
                            {PAYMENT_METHOD_LABELS[tx.paymentMethod]}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`text-sm font-semibold font-num ${
                          isIncome
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
                        {formatCurrency(tx.amount, currency)}
                      </span>
                      <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => onEditTransaction(tx)}
                          className="p-1.5 rounded-md text-slate-400 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-500/10 transition-colors cursor-pointer"
                          aria-label={`แก้ไข ${tx.title}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTransaction(tx)}
                          className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
                          aria-label={`ลบ ${tx.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Monthly Budget Snapshot */}
        <div className="xl:col-span-5 flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              สถานะงบประมาณรายหมวด
            </h2>
            <button
              type="button"
              onClick={() => onNavigate(AppView.BUDGETS)}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-600 dark:text-teal-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>จัดการงบ</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 p-6 space-y-5">
            {budgetSummary.length === 0 ? (
              <div className="text-center py-8 text-sm text-slate-500 dark:text-slate-400">
                ยังไม่ได้ตั้งงบประมาณรายหมวด
              </div>
            ) : (
              budgetSummary.map((item) => {
                const pct = Math.min(100, item.ratio * 100);
                const isOver = item.spent > item.limit;
                const isWarn = !isOver && item.ratio >= 0.8;
                const barColor = isOver
                  ? 'bg-rose-500'
                  : isWarn
                    ? 'bg-amber-500'
                    : 'bg-teal-500';
                return (
                  <div key={item.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {item.label}
                      </span>
                      <span className="text-xs font-num text-slate-600 dark:text-slate-400 shrink-0">
                        <strong className="text-slate-900 dark:text-white font-semibold">
                          {formatCurrency(item.spent, currency)}
                        </strong>{' '}
                        / {formatCurrency(item.limit, currency)}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor} transition-all duration-300`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span
                        className={`inline-flex items-center gap-1 ${
                          isOver
                            ? 'text-rose-600 dark:text-rose-400 font-medium'
                            : isWarn
                              ? 'text-amber-600 dark:text-amber-400 font-medium'
                              : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {(isOver || isWarn) && (
                          <AlertCircle className="h-3 w-3" aria-hidden="true" />
                        )}
                        {isOver
                          ? `เกินงบ ${formatCurrency(item.spent - item.limit, currency)}`
                          : `คงเหลือ ${formatCurrency(item.limit - item.spent, currency)}`}
                      </span>
                      <span className="font-num text-slate-400 dark:text-slate-500">
                        {(item.ratio * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
