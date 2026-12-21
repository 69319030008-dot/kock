import { CURRENCY_CONFIG, getCategoryMeta, PAYMENT_METHOD_LABELS } from '../constants/categories';
import { CurrencyCode, Transaction, TransactionType } from '../types';

export function formatCurrency(amount: number, currency: CurrencyCode = 'THB', showDecimals = false): string {
  const cfg = CURRENCY_CONFIG[currency] ?? CURRENCY_CONFIG.THB;
  const isWhole = Number.isInteger(amount);
  const fractionDigits = showDecimals || !isWhole ? (currency === 'JPY' ? 0 : 2) : 0;

  try {
    const formatted = new Intl.NumberFormat(cfg.locale, {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(Math.abs(amount));
    const sign = amount < 0 ? '-' : '';
    return `${sign}${cfg.symbol}${formatted}`;
  } catch {
    return `${amount < 0 ? '-' : ''}${cfg.symbol}${Math.abs(amount).toLocaleString()}`;
  }
}

export function formatCompactNumber(amount: number): string {
  const abs = Math.abs(amount);
  if (abs >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${(amount / 1_000).toFixed(abs >= 10_000 ? 0 : 1)}k`;
  return amount.toFixed(0);
}

const THAI_MONTHS_SHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const THAI_MONTHS_FULL = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

export function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7); // YYYY-MM
}

export function getCurrentMonthKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const date = new Date(Number(yStr), Number(mStr) - 1 + deltaMonths, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(monthKey: string, style: 'short' | 'full' = 'full'): string {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr);
  const monthIdx = Number(mStr) - 1;
  if (Number.isNaN(year) || monthIdx < 0 || monthIdx > 11) return monthKey;
  const buddhistYear = year + 543;
  if (style === 'short') {
    return `${THAI_MONTHS_SHORT[monthIdx]} ${String(buddhistYear).slice(-2)}`;
  }
  return `${THAI_MONTHS_FULL[monthIdx]} ${buddhistYear}`;
}

export function formatThaiDate(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const y = Number(parts[0]) + 543;
  const m = Number(parts[1]) - 1;
  const d = Number(parts[2]);
  if (m < 0 || m > 11) return dateStr;
  return `${d} ${THAI_MONTHS_SHORT[m]} ${String(y).slice(-2)}`;
}

export function exportTransactionsToCsv(transactions: Transaction[]): void {
  const headers = ['วันที่', 'ประเภท', 'รายการ', 'หมวดหมู่', 'ช่องทางชำระเงิน', 'จำนวนเงิน', 'หมายเหตุ'];
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = transactions.map((tx) => [
    tx.date,
    tx.type === TransactionType.INCOME ? 'รายรับ' : 'รายจ่าย',
    tx.title,
    getCategoryMeta(tx.category).label,
    PAYMENT_METHOD_LABELS[tx.paymentMethod] ?? tx.paymentMethod,
    tx.type === TransactionType.INCOME ? tx.amount : -tx.amount,
    tx.note ?? '',
  ]);

  // UTF-8 BOM ensures Excel reads Thai text properly
  const csvContent = '\uFEFF' + [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `kebtang-transactions-${getTodayDateString()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportBackupJson(data: unknown): void {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `kebtang-backup-${getTodayDateString()}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tx_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}
