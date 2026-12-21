import { useMemo, useState } from 'react';
import { AlertCircle, Check, CheckCircle2, ChevronLeft, ChevronRight, Pencil, X } from 'lucide-react';
import { CategoryIcon } from '../components/CategoryIcon';
import { EXPENSE_CATEGORIES } from '../constants/categories';
import { BudgetMap, CurrencyCode, Transaction, TransactionType } from '../types';
import { formatCurrency, formatMonthLabel, getMonthKey, shiftMonthKey } from '../utils/format';

interface BudgetsViewProps {
  transactions: Transaction[];
  budgets: BudgetMap;
  selectedMonth: string;
  onChangeMonth: (monthKey: string) => void;
  currency: CurrencyCode;
  onUpdateBudget: (categoryId: string, limit: number) => void;
}

export function BudgetsView({
  transactions,
  budgets,
  selectedMonth,
  onChangeMonth,
  currency,
  onUpdateBudget,
}: BudgetsViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftAmount, setDraftAmount] = useState('');

  const spentByCategory = useMemo(() => {
    const map = new Map<string, number>();
    transactions
      .filter((t) => getMonthKey(t.date) === selectedMonth && t.type === TransactionType.EXPENSE)
      .forEach((t) => {
        map.set(t.category, (map.get(t.category) ?? 0) + t.amount);
      });
    return map;
  }, [transactions, selectedMonth]);

  const totals = useMemo(() => {
    let totalBudget = 0;
    let totalSpent = 0;
    EXPENSE_CATEGORIES.forEach((cat) => {
      totalBudget += budgets[cat.id] ?? 0;
      totalSpent += spentByCategory.get(cat.id) ?? 0;
    });
    const ratio = totalBudget > 0 ? totalSpent / totalBudget : 0;
    return { totalBudget, totalSpent, remaining: totalBudget - totalSpent, ratio };
  }, [budgets, spentByCategory]);

  const startEdit = (catId: string) => {
    setEditingId(catId);
    setDraftAmount(String(budgets[catId] ?? 0));
  };

  const commitEdit = (catId: string) => {
    const parsed = parseFloat(draftAmount);
    const safeVal = Number.isNaN(parsed) || parsed < 0 ? 0 : Math.round(parsed);
    onUpdateBudget(catId, safeVal);
    setEditingId(null);
  };

  const totalPct = Math.min(100, totals.ratio * 100);
  const totalOver = totals.totalSpent > totals.totalBudget && totals.totalBudget > 0;

  return (
    <div className="space-y-6">
      {/* Month selector */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          กำหนดเพดานค่าใช้จ่ายรายหมวดเพื่อควบคุมงบประมาณประจำเดือน
        </p>
        <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 self-start">
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonthKey(selectedMonth, -1))}
            className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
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
            className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            aria-label="เดือนถัดไป"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Overall Monthly Budget Summary */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">งบประมาณรวมต่อเดือน</div>
            <div className="mt-1 text-2xl font-bold font-num text-slate-900 dark:text-white">
              {formatCurrency(totals.totalBudget, currency)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">ใช้จ่ายไปแล้ว</div>
            <div
              className={`mt-1 text-2xl font-bold font-num ${
                totalOver ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'
              }`}
            >
              {formatCurrency(totals.totalSpent, currency)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {totalOver ? 'เกินงบประมาณรวม' : 'งบประมาณคงเหลือ'}
            </div>
            <div
              className={`mt-1 text-2xl font-bold font-num ${
                totalOver ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {formatCurrency(Math.abs(totals.remaining), currency)}
            </div>
          </div>
        </div>

        <div className="space-y-2 pt-2">
          <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                totalOver ? 'bg-rose-500' : totals.ratio >= 0.8 ? 'bg-amber-500' : 'bg-teal-500'
              }`}
              style={{ width: `${totalPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>สัดส่วนการใช้งบรวม</span>
            <span className="font-num font-semibold text-slate-800 dark:text-slate-200">
              {(totals.ratio * 100).toFixed(1)}%
            </span>
          </div>
        </div>
      </section>

      {/* Per-category budget cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {EXPENSE_CATEGORIES.map((cat) => {
          const limit = budgets[cat.id] ?? 0;
          const spent = spentByCategory.get(cat.id) ?? 0;
          const ratio = limit > 0 ? spent / limit : 0;
          const pct = Math.min(100, ratio * 100);
          const isOver = limit > 0 && spent > limit;
          const isWarn = limit > 0 && !isOver && ratio >= 0.8;
          const isEditing = editingId === cat.id;

          return (
            <div
              key={cat.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-white shrink-0"
                    style={{ backgroundColor: cat.color }}
                  >
                    <CategoryIcon name={cat.icon} className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {cat.label}
                    </h3>
                    <div className="text-xs font-num text-slate-500 dark:text-slate-400 mt-0.5">
                      ใช้แล้ว {formatCurrency(spent, currency)}
                      {limit > 0 ? ` จาก ${formatCurrency(limit, currency)}` : ' · ยังไม่กำหนดงบ'}
                    </div>
                  </div>
                </div>

                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => startEdit(cat.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                  >
                    <Pencil className="h-3 w-3" aria-hidden="true" />
                    ตั้งงบ
                  </button>
                )}
              </div>

              {isEditing ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    commitEdit(cat.id);
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={draftAmount}
                    onChange={(e) => setDraftAmount(e.target.value)}
                    autoFocus
                    aria-label={`งบประมาณสำหรับ ${cat.label}`}
                    className="flex-1 rounded-lg border border-teal-500 bg-white dark:bg-slate-800 px-3 py-1.5 text-sm font-num text-slate-900 dark:text-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center rounded-lg bg-teal-600 p-2 text-white hover:bg-teal-700 cursor-pointer"
                    aria-label="บันทึกงบประมาณ"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    aria-label="ยกเลิก"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </form>
              ) : (
                <div className="space-y-1.5">
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        limit === 0
                          ? 'bg-slate-300 dark:bg-slate-700'
                          : isOver
                            ? 'bg-rose-500'
                            : isWarn
                              ? 'bg-amber-500'
                              : 'bg-teal-500'
                      }`}
                      style={{ width: `${limit > 0 ? pct : 0}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    {limit === 0 ? (
                      <span className="text-slate-400 dark:text-slate-500">
                        กด “ตั้งงบ” เพื่อเริ่มติดตามหมวดนี้
                      </span>
                    ) : isOver ? (
                      <span className="inline-flex items-center gap-1 font-medium text-rose-600 dark:text-rose-400">
                        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        เกินงบ {formatCurrency(spent - limit, currency)}
                      </span>
                    ) : isWarn ? (
                      <span className="inline-flex items-center gap-1 font-medium text-amber-600 dark:text-amber-400">
                        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        ใกล้เต็มงบ (เหลือ {formatCurrency(limit - spent, currency)})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        คงเหลือ {formatCurrency(limit - spent, currency)}
                      </span>
                    )}
                    {limit > 0 && (
                      <span className="font-num text-slate-500 dark:text-slate-400">
                        {(ratio * 100).toFixed(0)}%
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}
