import { useMemo, useState } from 'react';
import { Download, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { CategoryIcon } from '../components/CategoryIcon';
import { ALL_CATEGORIES, getCategoryMeta, PAYMENT_METHOD_LABELS } from '../constants/categories';
import { CurrencyCode, Transaction, TransactionType } from '../types';
import {
  exportTransactionsToCsv,
  formatCurrency,
  formatMonthLabel,
  formatThaiDate,
  getMonthKey,
} from '../utils/format';

interface TransactionsViewProps {
  transactions: Transaction[];
  currency: CurrencyCode;
  onAddTransaction: (type?: TransactionType) => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (tx: Transaction) => void;
  onExported: (count: number) => void;
}

type SortKey = 'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc';

export function TransactionsView({
  transactions,
  currency,
  onAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
  onExported,
}: TransactionsViewProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState('all');
  const [sortBy, setSortBy] = useState<SortKey>('date_desc');

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    transactions.forEach((t) => set.add(getMonthKey(t.date)));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  const categoryOptions = useMemo(() => {
    if (typeFilter === 'all') return ALL_CATEGORIES;
    return ALL_CATEGORIES.filter((c) => c.type === typeFilter);
  }, [typeFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = transactions.filter((t) => {
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      if (monthFilter !== 'all' && getMonthKey(t.date) !== monthFilter) return false;
      if (q) {
        const catLabel = getCategoryMeta(t.category).label.toLowerCase();
        const pmLabel = (PAYMENT_METHOD_LABELS[t.paymentMethod] ?? '').toLowerCase();
        const haystack = `${t.title} ${t.note ?? ''} ${catLabel} ${pmLabel}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      switch (sortBy) {
        case 'date_asc':
          return a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);
        case 'amount_desc':
          return b.amount - a.amount;
        case 'amount_asc':
          return a.amount - b.amount;
        case 'date_desc':
        default:
          return b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);
      }
    });
  }, [transactions, search, typeFilter, categoryFilter, monthFilter, sortBy]);

  const totals = useMemo(() => {
    const income = filtered
      .filter((t) => t.type === TransactionType.INCOME)
      .reduce((s, t) => s + t.amount, 0);
    const expense = filtered
      .filter((t) => t.type === TransactionType.EXPENSE)
      .reduce((s, t) => s + t.amount, 0);
    return { income, expense, net: income - expense };
  }, [filtered]);

  const hasActiveFilters =
    search.trim() !== '' || typeFilter !== 'all' || categoryFilter !== 'all' || monthFilter !== 'all';

  const resetFilters = () => {
    setSearch('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setMonthFilter('all');
  };

  const handleExport = () => {
    exportTransactionsToCsv(filtered);
    onExported(filtered.length);
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Segmented type filter */}
          <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800 self-start">
            {(
              [
                { value: 'all', label: 'ทั้งหมด' },
                { value: TransactionType.INCOME, label: 'รายรับ' },
                { value: TransactionType.EXPENSE, label: 'รายจ่าย' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setTypeFilter(opt.value);
                  setCategoryFilter('all');
                }}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  typeFilter === opt.value
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Search & Export */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1 sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ค้นหาชื่อรายการ, หมวดหมู่..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:border-teal-500 focus:outline-none transition-colors"
              />
            </div>

            <button
              type="button"
              onClick={handleExport}
              disabled={filtered.length === 0}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>ส่งออก CSV</span>
            </button>

            <button
              type="button"
              onClick={() => onAddTransaction(typeFilter === 'all' ? TransactionType.EXPENSE : typeFilter)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-teal-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>เพิ่มรายการ</span>
            </button>
          </div>
        </div>

        {/* Secondary filters */}
        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            aria-label="กรองตามเดือน"
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:border-teal-500 focus:outline-none"
          >
            <option value="all">ทุกเดือน</option>
            {availableMonths.map((mk) => (
              <option key={mk} value={mk}>
                {formatMonthLabel(mk, 'full')}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="กรองตามหมวดหมู่"
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:border-teal-500 focus:outline-none"
          >
            <option value="all">ทุกหมวดหมู่</option>
            {categoryOptions.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            aria-label="เรียงลำดับ"
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:border-teal-500 focus:outline-none"
          >
            <option value="date_desc">เรียง: วันที่ล่าสุดก่อน</option>
            <option value="date_asc">เรียง: วันที่เก่าสุดก่อน</option>
            <option value="amount_desc">เรียง: ยอดเงินมากไปน้อย</option>
            <option value="amount_asc">เรียง: ยอดเงินน้อยไปมาก</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              ล้างตัวกรอง
            </button>
          )}
        </div>
      </div>

      {/* Filtered Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-3.5 flex items-center justify-between">
          <span className="text-xs text-slate-500 dark:text-slate-400">รายรับ ({filtered.filter((t) => t.type === TransactionType.INCOME).length} รายการ)</span>
          <span className="text-sm font-semibold font-num text-emerald-600 dark:text-emerald-400">
            +{formatCurrency(totals.income, currency)}
          </span>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-3.5 flex items-center justify-between">
          <span className="text-xs text-slate-500 dark:text-slate-400">รายจ่าย ({filtered.filter((t) => t.type === TransactionType.EXPENSE).length} รายการ)</span>
          <span className="text-sm font-semibold font-num text-rose-600 dark:text-rose-400">
            -{formatCurrency(totals.expense, currency)}
          </span>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-3.5 flex items-center justify-between">
          <span className="text-xs text-slate-500 dark:text-slate-400">สุทธิ ({filtered.length} รายการ)</span>
          <span
            className={`text-sm font-semibold font-num ${
              totals.net >= 0 ? 'text-slate-900 dark:text-white' : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {totals.net > 0 ? '+' : ''}
            {formatCurrency(totals.net, currency)}
          </span>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {transactions.length === 0
                ? 'ยังไม่มีรายการรายรับ-รายจ่าย'
                : 'ไม่พบรายการที่ตรงกับเงื่อนไขการค้นหา'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {transactions.length === 0
                ? 'เริ่มต้นบันทึกรายการแรกของคุณเพื่อดูสรุปภาพรวมการเงิน'
                : 'ลองเปลี่ยนคำค้นหาหรือล้างตัวกรองเพื่อดูรายการทั้งหมด'}
            </p>
            <div className="mt-4">
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  ล้างตัวกรองทั้งหมด
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onAddTransaction(TransactionType.EXPENSE)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 transition-colors cursor-pointer"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  เพิ่มรายการแรก
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 pl-6 pr-3 whitespace-nowrap">วันที่</th>
                  <th className="py-3 px-3">รายการ</th>
                  <th className="py-3 px-3 whitespace-nowrap hidden md:table-cell">หมวดหมู่</th>
                  <th className="py-3 px-3 whitespace-nowrap hidden lg:table-cell">ช่องทางชำระ</th>
                  <th className="py-3 px-3 whitespace-nowrap hidden sm:table-cell">ประเภท</th>
                  <th className="py-3 px-3 text-right whitespace-nowrap">จำนวนเงิน</th>
                  <th className="py-3 pl-3 pr-6 text-right whitespace-nowrap">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                {filtered.map((tx) => {
                  const cat = getCategoryMeta(tx.category);
                  const isIncome = tx.type === TransactionType.INCOME;
                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 pl-6 pr-3 whitespace-nowrap text-xs font-num text-slate-600 dark:text-slate-400">
                        {formatThaiDate(tx.date)}
                      </td>
                      <td className="py-3 px-3 min-w-[180px]">
                        <div className="flex items-center gap-3">
                          <span
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-white shrink-0"
                            style={{ backgroundColor: cat.color }}
                          >
                            <CategoryIcon name={cat.icon} className="h-3.5 w-3.5" />
                          </span>
                          <div className="min-w-0">
                            <div className="font-medium text-slate-900 dark:text-white truncate max-w-[260px]">
                              {tx.title}
                            </div>
                            {tx.note && (
                              <div className="text-xs text-slate-400 dark:text-slate-500 truncate max-w-[260px]">
                                {tx.note}
                              </div>
                            )}
                            <div className="md:hidden text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {cat.label} · {PAYMENT_METHOD_LABELS[tx.paymentMethod]}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-slate-600 dark:text-slate-300 hidden md:table-cell">
                        {cat.label}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-slate-500 dark:text-slate-400 hidden lg:table-cell">
                        {PAYMENT_METHOD_LABELS[tx.paymentMethod]}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-xs font-medium hidden sm:table-cell">
                        <span
                          className={
                            isIncome
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }
                        >
                          {isIncome ? 'รายรับ' : 'รายจ่าย'}
                        </span>
                      </td>
                      <td
                        className={`py-3 px-3 text-right whitespace-nowrap font-semibold font-num ${
                          isIncome
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
                        {formatCurrency(tx.amount, currency)}
                      </td>
                      <td className="py-3 pl-3 pr-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditTransaction(tx)}
                            className="p-1.5 rounded-md text-slate-400 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-500/10 transition-colors cursor-pointer"
                            aria-label={`แก้ไข ${tx.title}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTransaction(tx)}
                            className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
                            aria-label={`ลบ ${tx.title}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
