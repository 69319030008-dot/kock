import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CategoryIcon } from '../components/CategoryIcon';
import { getCategoryMeta } from '../constants/categories';
import { CurrencyCode, ThemeMode, Transaction, TransactionType } from '../types';
import {
  formatCompactNumber,
  formatCurrency,
  formatMonthLabel,
  getMonthKey,
  shiftMonthKey,
} from '../utils/format';

interface AnalyticsViewProps {
  transactions: Transaction[];
  selectedMonth: string;
  currency: CurrencyCode;
  theme: ThemeMode;
}

type RangeOption = '3m' | '6m' | 'all';

export function AnalyticsView({
  transactions,
  selectedMonth,
  currency,
  theme,
}: AnalyticsViewProps) {
  const [range, setRange] = useState<RangeOption>('6m');
  const isDark = theme === ThemeMode.DARK;
  const gridStroke = isDark ? '#1e293b' : '#f1f5f9';
  const tickFill = isDark ? '#94a3b8' : '#64748b';

  const monthsList = useMemo(() => {
    if (range === 'all') {
      const set = new Set<string>();
      transactions.forEach((t) => set.add(getMonthKey(t.date)));
      const arr = Array.from(set).sort();
      return arr.length > 0 ? arr : [selectedMonth];
    }
    const count = range === '3m' ? 3 : 6;
    const out: string[] = [];
    for (let i = -(count - 1); i <= 0; i++) {
      out.push(shiftMonthKey(selectedMonth, i));
    }
    return out;
  }, [range, transactions, selectedMonth]);

  const monthSet = useMemo(() => new Set(monthsList), [monthsList]);

  const rangedTransactions = useMemo(
    () => transactions.filter((t) => monthSet.has(getMonthKey(t.date))),
    [transactions, monthSet],
  );

  const monthlyData = useMemo(() => {
    return monthsList.map((mk) => {
      const items = transactions.filter((t) => getMonthKey(t.date) === mk);
      const income = items
        .filter((t) => t.type === TransactionType.INCOME)
        .reduce((s, t) => s + t.amount, 0);
      const expense = items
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
  }, [monthsList, transactions]);

  const summary = useMemo(() => {
    const totalIncome = rangedTransactions
      .filter((t) => t.type === TransactionType.INCOME)
      .reduce((s, t) => s + t.amount, 0);
    const totalExpense = rangedTransactions
      .filter((t) => t.type === TransactionType.EXPENSE)
      .reduce((s, t) => s + t.amount, 0);
    const monthsCount = Math.max(1, monthsList.length);
    return {
      totalIncome,
      totalExpense,
      totalNet: totalIncome - totalExpense,
      avgIncome: totalIncome / monthsCount,
      avgExpense: totalExpense / monthsCount,
      savingsRate: totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : null,
    };
  }, [rangedTransactions, monthsList]);

  const buildRanking = (type: TransactionType) => {
    const map = new Map<string, number>();
    rangedTransactions
      .filter((t) => t.type === type)
      .forEach((t) => map.set(t.category, (map.get(t.category) ?? 0) + t.amount));
    const total = Array.from(map.values()).reduce((s, v) => s + v, 0);
    return Array.from(map.entries())
      .map(([catId, amount]) => {
        const meta = getCategoryMeta(catId);
        return {
          ...meta,
          amount,
          percent: total > 0 ? (amount / total) * 100 : 0,
        };
      })
      .sort((a, b) => b.amount - a.amount);
  };

  const expenseRanking = useMemo(
    () => buildRanking(TransactionType.EXPENSE),
    [rangedTransactions],
  );
  const incomeRanking = useMemo(
    () => buildRanking(TransactionType.INCOME),
    [rangedTransactions],
  );

  // Daily spending for selected month
  const dailyExpenseSeries = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const daysInMonth = new Date(y, m, 0).getDate();
    const map = new Map<number, number>();
    transactions
      .filter((t) => getMonthKey(t.date) === selectedMonth && t.type === TransactionType.EXPENSE)
      .forEach((t) => {
        const day = Number(t.date.slice(8, 10));
        map.set(day, (map.get(day) ?? 0) + t.amount);
      });
    const list = [];
    for (let d = 1; d <= daysInMonth; d++) {
      list.push({ day: String(d), expense: map.get(d) ?? 0 });
    }
    return list;
  }, [transactions, selectedMonth]);

  return (
    <div className="space-y-6">
      {/* Range segmented selector */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            วิเคราะห์แนวโน้มรายรับ-รายจ่ายและจัดอันดับหมวดหมู่สำคัญ
          </p>
        </div>
        <div className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 self-start">
          {(
            [
              { id: '3m', label: '3 เดือน' },
              { id: '6m', label: '6 เดือน' },
              { id: 'all', label: 'ทั้งหมด' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRange(opt.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                range === opt.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">รายรับเฉลี่ยต่อเดือน</div>
          <div className="mt-2 text-2xl font-bold font-num text-emerald-600 dark:text-emerald-400">
            {formatCurrency(summary.avgIncome, currency)}
          </div>
          <div className="mt-1 text-xs text-slate-400 dark:text-slate-500">
            รวม {formatCurrency(summary.totalIncome, currency)}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">รายจ่ายเฉลี่ยต่อเดือน</div>
          <div className="mt-2 text-2xl font-bold font-num text-rose-600 dark:text-rose-400">
            {formatCurrency(summary.avgExpense, currency)}
          </div>
          <div className="mt-1 text-xs text-slate-400 dark:text-slate-500">
            รวม {formatCurrency(summary.totalExpense, currency)}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">เงินคงเหลือสะสมในช่วงนี้</div>
          <div
            className={`mt-2 text-2xl font-bold font-num ${
              summary.totalNet >= 0
                ? 'text-slate-900 dark:text-white'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {summary.totalNet > 0 ? '+' : ''}
            {formatCurrency(summary.totalNet, currency)}
          </div>
          <div className="mt-1 text-xs text-slate-400 dark:text-slate-500">
            จำนวน {monthsList.length} เดือน
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">อัตราการออมเฉลี่ย</div>
          <div className="mt-2 text-2xl font-bold font-num text-teal-600 dark:text-teal-400">
            {summary.savingsRate === null ? '—' : `${summary.savingsRate.toFixed(1)}%`}
          </div>
          <div className="mt-1 text-xs text-slate-400 dark:text-slate-500">
            เทียบจากรายรับรวมในช่วงที่เลือก
          </div>
        </div>
      </section>

      {/* Monthly Comparison + Net Savings */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-1">
            เปรียบเทียบรายรับและรายจ่ายรายเดือน
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            แสดงยอดรวมแยกตามเดือนในช่วงเวลาที่เลือก
          </p>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={monthlyData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: tickFill, fontSize: 12 }} />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: tickFill, fontSize: 12 }}
                  tickFormatter={(v) => formatCompactNumber(Number(v))}
                />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(51,65,85,0.28)' : 'rgba(241,245,249,0.8)' }}
                  content={({ active, payload, label }) => {
                    if (!active || !payload || payload.length === 0) return null;
                    const inc = Number(payload.find((p) => p.dataKey === 'income')?.value ?? 0);
                    const exp = Number(payload.find((p) => p.dataKey === 'expense')?.value ?? 0);
                    return (
                      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 shadow-lg text-xs space-y-1">
                        <div className="font-semibold text-slate-900 dark:text-white">{label}</div>
                        <div className="flex justify-between gap-5">
                          <span className="text-emerald-600 dark:text-emerald-400">รายรับ</span>
                          <span className="font-num font-medium">{formatCurrency(inc, currency)}</span>
                        </div>
                        <div className="flex justify-between gap-5">
                          <span className="text-rose-600 dark:text-rose-400">รายจ่าย</span>
                          <span className="font-num font-medium">{formatCurrency(exp, currency)}</span>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="income" name="รายรับ" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={32} />
                <Bar dataKey="expense" name="รายจ่าย" fill="#f43f5e" radius={[6, 6, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-1">
            กระแสเงินสดสุทธิรายเดือน
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            ค่าบวกหมายถึงรายรับมากกว่ารายจ่าย
          </p>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={monthlyData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: tickFill, fontSize: 12 }} />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: tickFill, fontSize: 12 }}
                  tickFormatter={(v) => formatCompactNumber(Number(v))}
                />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(51,65,85,0.28)' : 'rgba(241,245,249,0.8)' }}
                  content={({ active, payload, label }) => {
                    if (!active || !payload || !payload[0]) return null;
                    const val = Number(payload[0].value ?? 0);
                    return (
                      <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 shadow-lg text-xs">
                        <div className="font-semibold text-slate-900 dark:text-white">{label}</div>
                        <div
                          className={`mt-1 font-num font-semibold ${
                            val >= 0 ? 'text-teal-600 dark:text-teal-400' : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {val > 0 ? '+' : ''}
                          {formatCurrency(val, currency)}
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="net" radius={[6, 6, 0, 0]} maxBarSize={36}>
                  {monthlyData.map((entry) => (
                    <Cell key={entry.monthKey} fill={entry.net >= 0 ? '#0d9488' : '#e11d48'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Daily spending chart for selected month */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-1">
          รายจ่ายรายวันประจำเดือน {formatMonthLabel(selectedMonth, 'full')}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
          ช่วยให้เห็นวันที่มียอดใช้จ่ายสูงเด่นชัดตลอดทั้งเดือน
        </p>
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={dailyExpenseSeries} margin={{ top: 8, right: 4, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                tick={{ fill: tickFill, fontSize: 11 }}
                interval={1}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: tickFill, fontSize: 11 }}
                tickFormatter={(v) => formatCompactNumber(Number(v))}
              />
              <Tooltip
                cursor={{ fill: isDark ? 'rgba(51,65,85,0.28)' : 'rgba(241,245,249,0.8)' }}
                content={({ active, payload, label }) => {
                  if (!active || !payload || !payload[0]) return null;
                  const val = Number(payload[0].value ?? 0);
                  return (
                    <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 shadow-lg text-xs">
                      <div className="text-slate-500 dark:text-slate-400">
                        วันที่ {label} {formatMonthLabel(selectedMonth, 'full')}
                      </div>
                      <div className="font-num font-semibold text-slate-900 dark:text-white mt-0.5">
                        {formatCurrency(val, currency)}
                      </div>
                    </div>
                  );
                }}
              />
              <Bar dataKey="expense" fill="#0d9488" radius={[4, 4, 0, 0]} maxBarSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Category rankings side-by-side */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
            อันดับหมวดหมู่รายจ่าย
          </h2>
          {expenseRanking.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
              ยังไม่มีข้อมูลรายจ่ายในช่วงนี้
            </p>
          ) : (
            <div className="space-y-4">
              {expenseRanking.map((cat) => (
                <div key={cat.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded-md text-white shrink-0"
                        style={{ backgroundColor: cat.color }}
                      >
                        <CategoryIcon name={cat.icon} className="h-3.5 w-3.5" />
                      </span>
                      <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                        {cat.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-num text-slate-400 dark:text-slate-500">
                        {cat.percent.toFixed(1)}%
                      </span>
                      <span className="font-num font-semibold text-slate-900 dark:text-white w-24 text-right">
                        {formatCurrency(cat.amount, currency)}
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${cat.percent}%`, backgroundColor: cat.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
            อันดับแหล่งรายรับ
          </h2>
          {incomeRanking.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
              ยังไม่มีข้อมูลรายรับในช่วงนี้
            </p>
          ) : (
            <div className="space-y-4">
              {incomeRanking.map((cat) => (
                <div key={cat.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded-md text-white shrink-0"
                        style={{ backgroundColor: cat.color }}
                      >
                        <CategoryIcon name={cat.icon} className="h-3.5 w-3.5" />
                      </span>
                      <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                        {cat.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-num text-slate-400 dark:text-slate-500">
                        {cat.percent.toFixed(1)}%
                      </span>
                      <span className="font-num font-semibold text-emerald-600 dark:text-emerald-400 w-24 text-right">
                        {formatCurrency(cat.amount, currency)}
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${cat.percent}%`, backgroundColor: cat.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
