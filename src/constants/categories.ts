import { BudgetMap, CategoryMeta, PaymentMethod, TransactionType } from '../types';

export const INCOME_CATEGORIES: CategoryMeta[] = [
  { id: 'salary', label: 'เงินเดือน', type: TransactionType.INCOME, color: '#0D9488', icon: 'Briefcase' },
  { id: 'freelance', label: 'ฟรีแลนซ์', type: TransactionType.INCOME, color: '#0284C7', icon: 'Laptop' },
  { id: 'investment', label: 'การลงทุน / ปันผล', type: TransactionType.INCOME, color: '#16A34A', icon: 'TrendingUp' },
  { id: 'bonus', label: 'โบนัส / ค่าคอมฯ', type: TransactionType.INCOME, color: '#059669', icon: 'Award' },
  { id: 'business', label: 'รายได้ธุรกิจ / ขายของ', type: TransactionType.INCOME, color: '#2563EB', icon: 'Store' },
  { id: 'other_income', label: 'รายรับอื่นๆ', type: TransactionType.INCOME, color: '#64748B', icon: 'PlusCircle' },
];

export const EXPENSE_CATEGORIES: CategoryMeta[] = [
  { id: 'food', label: 'อาหารและเครื่องดื่ม', type: TransactionType.EXPENSE, color: '#E11D48', icon: 'Utensils', defaultBudget: 8000 },
  { id: 'housing', label: 'ที่อยู่อาศัย / ค่าเช่า', type: TransactionType.EXPENSE, color: '#0284C7', icon: 'Home', defaultBudget: 12000 },
  { id: 'transport', label: 'เดินทาง / น้ำมัน', type: TransactionType.EXPENSE, color: '#D97706', icon: 'Car', defaultBudget: 4000 },
  { id: 'shopping', label: 'ช้อปปิ้ง / ของใช้', type: TransactionType.EXPENSE, color: '#7C3AED', icon: 'ShoppingBag', defaultBudget: 5000 },
  { id: 'utilities', label: 'ค่าน้ำ / ไฟ / เน็ต', type: TransactionType.EXPENSE, color: '#0D9488', icon: 'Zap', defaultBudget: 3500 },
  { id: 'health', label: 'สุขภาพ / ยา', type: TransactionType.EXPENSE, color: '#16A34A', icon: 'HeartPulse', defaultBudget: 2000 },
  { id: 'entertainment', label: 'บันเทิง / ท่องเที่ยว', type: TransactionType.EXPENSE, color: '#EA580C', icon: 'Film', defaultBudget: 3000 },
  { id: 'education', label: 'การศึกษา / คอร์สเรียน', type: TransactionType.EXPENSE, color: '#4F46E5', icon: 'GraduationCap', defaultBudget: 2000 },
  { id: 'savings', label: 'ออมเงิน / กองทุน', type: TransactionType.EXPENSE, color: '#059669', icon: 'PiggyBank', defaultBudget: 8000 },
  { id: 'other_expense', label: 'รายจ่ายอื่นๆ', type: TransactionType.EXPENSE, color: '#64748B', icon: 'Receipt', defaultBudget: 1500 },
];

export const ALL_CATEGORIES: CategoryMeta[] = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];

export function getCategoryMeta(categoryId: string): CategoryMeta {
  return (
    ALL_CATEGORIES.find((c) => c.id === categoryId) ?? {
      id: categoryId,
      label: 'อื่นๆ',
      type: TransactionType.EXPENSE,
      color: '#64748B',
      icon: 'Receipt',
    }
  );
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  [PaymentMethod.PROMPTPAY]: 'พร้อมเพย์',
  [PaymentMethod.BANK_TRANSFER]: 'โอนเงินธนาคาร',
  [PaymentMethod.CREDIT_CARD]: 'บัตรเครดิต',
  [PaymentMethod.CASH]: 'เงินสด',
  [PaymentMethod.E_WALLET]: 'อี-วอลเล็ต',
};

export const DEFAULT_BUDGETS: BudgetMap = EXPENSE_CATEGORIES.reduce<BudgetMap>((acc, cat) => {
  if (typeof cat.defaultBudget === 'number') {
    acc[cat.id] = cat.defaultBudget;
  }
  return acc;
}, {});

export const CURRENCY_CONFIG = {
  THB: { symbol: '฿', locale: 'th-TH', label: 'บาท (THB ฿)' },
  USD: { symbol: '$', locale: 'en-US', label: 'ดอลลาร์สหรัฐ (USD $)' },
  EUR: { symbol: '€', locale: 'de-DE', label: 'ยูโร (EUR €)' },
  JPY: { symbol: '¥', locale: 'ja-JP', label: 'เยนญี่ปุ่น (JPY ¥)' },
} as const;
