import { DEFAULT_BUDGETS } from '../constants/categories';
import { AppSettings, BudgetMap, PaymentMethod, ThemeMode, Transaction, TransactionType } from '../types';
import { generateId, getCurrentMonthKey, shiftMonthKey } from './format';

const STORAGE_KEYS = {
  transactions: 'kebtang_transactions_v1',
  budgets: 'kebtang_budgets_v1',
  settings: 'kebtang_settings_v1',
  initialized: 'kebtang_initialized_v1',
} as const;

export function createSampleTransactions(): Transaction[] {
  const currentMonth = getCurrentMonthKey();
  const makeDate = (monthOffset: number, day: number) => {
    const mk = shiftMonthKey(currentMonth, monthOffset);
    const [y, m] = mk.split('-').map(Number);
    const maxDay = new Date(y, m, 0).getDate();
    const safeDay = Math.min(Math.max(1, day), maxDay);
    return `${mk}-${String(safeDay).padStart(2, '0')}`;
  };

  const today = new Date().getDate();
  const curDay = (preferred: number) => Math.min(preferred, Math.max(1, today));

  const entries: Array<Omit<Transaction, 'id' | 'createdAt'>> = [
    // Current month
    { type: TransactionType.INCOME, amount: 48000, title: 'เงินเดือนประจำเดือน', category: 'salary', date: makeDate(0, curDay(1)), paymentMethod: PaymentMethod.BANK_TRANSFER, note: 'บริษัท' },
    { type: TransactionType.INCOME, amount: 12500, title: 'งานออกแบบเว็บไซต์ลูกค้า', category: 'freelance', date: makeDate(0, curDay(8)), paymentMethod: PaymentMethod.PROMPTPAY, note: 'งวดสุดท้าย' },
    { type: TransactionType.INCOME, amount: 2450, title: 'เงินปันผลกองทุนรวม', category: 'investment', date: makeDate(0, curDay(14)), paymentMethod: PaymentMethod.BANK_TRANSFER },
    { type: TransactionType.EXPENSE, amount: 11500, title: 'ค่าเช่าคอนโดและค่าส่วนกลาง', category: 'housing', date: makeDate(0, curDay(2)), paymentMethod: PaymentMethod.BANK_TRANSFER },
    { type: TransactionType.EXPENSE, amount: 2380, title: 'ค่าไฟฟ้าและอินเทอร์เน็ตบ้าน', category: 'utilities', date: makeDate(0, curDay(5)), paymentMethod: PaymentMethod.PROMPTPAY },
    { type: TransactionType.EXPENSE, amount: 7500, title: 'โอนเข้ากองทุนสำรองฉุกเฉิน', category: 'savings', date: makeDate(0, curDay(3)), paymentMethod: PaymentMethod.BANK_TRANSFER },
    { type: TransactionType.EXPENSE, amount: 1850, title: 'เติมน้ำมันรถและทางด่วน', category: 'transport', date: makeDate(0, curDay(7)), paymentMethod: PaymentMethod.CREDIT_CARD },
    { type: TransactionType.EXPENSE, amount: 3420, title: 'ช้อปปิ้งของใช้เข้าบ้าน', category: 'shopping', date: makeDate(0, curDay(10)), paymentMethod: PaymentMethod.CREDIT_CARD },
    { type: TransactionType.EXPENSE, amount: 1650, title: 'มื้อเย็นกับครอบครัว', category: 'food', date: makeDate(0, curDay(11)), paymentMethod: PaymentMethod.PROMPTPAY },
    { type: TransactionType.EXPENSE, amount: 890, title: 'ค่าเดินทาง BTS/MRT และกาแฟ', category: 'food', date: makeDate(0, curDay(13)), paymentMethod: PaymentMethod.E_WALLET },
    { type: TransactionType.EXPENSE, amount: 1290, title: 'ซื้อวิตามินและของใช้สุขภาพ', category: 'health', date: makeDate(0, curDay(15)), paymentMethod: PaymentMethod.CREDIT_CARD },
    { type: TransactionType.EXPENSE, amount: 2150, title: 'อาหารกลางวันและซูเปอร์มาร์เก็ต', category: 'food', date: makeDate(0, curDay(18)), paymentMethod: PaymentMethod.PROMPTPAY },
    { type: TransactionType.EXPENSE, amount: 980, title: 'สมัครสตรีมมิ่งและดูหนัง', category: 'entertainment', date: makeDate(0, curDay(19)), paymentMethod: PaymentMethod.CREDIT_CARD },
    { type: TransactionType.EXPENSE, amount: 1450, title: 'คอร์สเรียนออนไลน์เสริมทักษะ', category: 'education', date: makeDate(0, curDay(20)), paymentMethod: PaymentMethod.CREDIT_CARD },

    // Month -1
    { type: TransactionType.INCOME, amount: 48000, title: 'เงินเดือนประจำเดือน', category: 'salary', date: makeDate(-1, 1), paymentMethod: PaymentMethod.BANK_TRANSFER },
    { type: TransactionType.INCOME, amount: 9000, title: 'งานที่ปรึกษา UI/UX', category: 'freelance', date: makeDate(-1, 12), paymentMethod: PaymentMethod.PROMPTPAY },
    { type: TransactionType.EXPENSE, amount: 11500, title: 'ค่าเช่าคอนโด', category: 'housing', date: makeDate(-1, 2), paymentMethod: PaymentMethod.BANK_TRANSFER },
    { type: TransactionType.EXPENSE, amount: 7000, title: 'ออมเงินรายเดือน', category: 'savings', date: makeDate(-1, 3), paymentMethod: PaymentMethod.BANK_TRANSFER },
    { type: TransactionType.EXPENSE, amount: 6800, title: 'ค่าอาหารและเครื่องดื่มรวม', category: 'food', date: makeDate(-1, 15), paymentMethod: PaymentMethod.PROMPTPAY },
    { type: TransactionType.EXPENSE, amount: 2950, title: 'ค่าเดินทางและน้ำมัน', category: 'transport', date: makeDate(-1, 18), paymentMethod: PaymentMethod.CREDIT_CARD },
    { type: TransactionType.EXPENSE, amount: 4600, title: 'เสื้อผ้าและอุปกรณ์ทำงาน', category: 'shopping', date: makeDate(-1, 21), paymentMethod: PaymentMethod.CREDIT_CARD },
    { type: TransactionType.EXPENSE, amount: 2420, title: 'ค่าน้ำ ไฟ และอินเทอร์เน็ต', category: 'utilities', date: makeDate(-1, 25), paymentMethod: PaymentMethod.PROMPTPAY },
    { type: TransactionType.EXPENSE, amount: 1900, title: 'ท่องเที่ยวสุดสัปดาห์', category: 'entertainment', date: makeDate(-1, 27), paymentMethod: PaymentMethod.CASH },

    // Month -2
    { type: TransactionType.INCOME, amount: 48000, title: 'เงินเดือนประจำเดือน', category: 'salary', date: makeDate(-2, 1), paymentMethod: PaymentMethod.BANK_TRANSFER },
    { type: TransactionType.INCOME, amount: 15000, title: 'ขายสินค้าออนไลน์', category: 'business', date: makeDate(-2, 16), paymentMethod: PaymentMethod.PROMPTPAY },
    { type: TransactionType.EXPENSE, amount: 11500, title: 'ค่าเช่าคอนโด', category: 'housing', date: makeDate(-2, 2), paymentMethod: PaymentMethod.BANK_TRANSFER },
    { type: TransactionType.EXPENSE, amount: 8000, title: 'กองทุน SSF/RMF', category: 'savings', date: makeDate(-2, 5), paymentMethod: PaymentMethod.BANK_TRANSFER },
    { type: TransactionType.EXPENSE, amount: 7200, title: 'ค่าอาหารและร้านกาแฟ', category: 'food', date: makeDate(-2, 19), paymentMethod: PaymentMethod.PROMPTPAY },
    { type: TransactionType.EXPENSE, amount: 3100, title: 'น้ำมันและค่าทางด่วน', category: 'transport', date: makeDate(-2, 20), paymentMethod: PaymentMethod.CREDIT_CARD },
    { type: TransactionType.EXPENSE, amount: 2510, title: 'สาธารณูปโภค', category: 'utilities', date: makeDate(-2, 24), paymentMethod: PaymentMethod.PROMPTPAY },
    { type: TransactionType.EXPENSE, amount: 3200, title: 'ของขวัญวันเกิดและของใช้', category: 'shopping', date: makeDate(-2, 26), paymentMethod: PaymentMethod.CREDIT_CARD },

    // Month -3
    { type: TransactionType.INCOME, amount: 46000, title: 'เงินเดือนประจำเดือน', category: 'salary', date: makeDate(-3, 1), paymentMethod: PaymentMethod.BANK_TRANSFER },
    { type: TransactionType.INCOME, amount: 7500, title: 'โบนัสโปรเจกต์พิเศษ', category: 'bonus', date: makeDate(-3, 20), paymentMethod: PaymentMethod.BANK_TRANSFER },
    { type: TransactionType.EXPENSE, amount: 11500, title: 'ค่าเช่าคอนโด', category: 'housing', date: makeDate(-3, 2), paymentMethod: PaymentMethod.BANK_TRANSFER },
    { type: TransactionType.EXPENSE, amount: 6500, title: 'ออมเงินฉุกเฉิน', category: 'savings', date: makeDate(-3, 4), paymentMethod: PaymentMethod.BANK_TRANSFER },
    { type: TransactionType.EXPENSE, amount: 6450, title: 'อาหารและซูเปอร์มาร์เก็ต', category: 'food', date: makeDate(-3, 17), paymentMethod: PaymentMethod.PROMPTPAY },
    { type: TransactionType.EXPENSE, amount: 2680, title: 'ค่าน้ำ ไฟ เน็ต', category: 'utilities', date: makeDate(-3, 23), paymentMethod: PaymentMethod.PROMPTPAY },
    { type: TransactionType.EXPENSE, amount: 3500, title: 'ตรวจสุขภาพประจำปี', category: 'health', date: makeDate(-3, 11), paymentMethod: PaymentMethod.CREDIT_CARD },
    { type: TransactionType.EXPENSE, amount: 2400, title: 'เดินทางต่างจังหวัด', category: 'transport', date: makeDate(-3, 28), paymentMethod: PaymentMethod.CASH },

    // Month -4
    { type: TransactionType.INCOME, amount: 46000, title: 'เงินเดือนประจำเดือน', category: 'salary', date: makeDate(-4, 1), paymentMethod: PaymentMethod.BANK_TRANSFER },
    { type: TransactionType.INCOME, amount: 5200, title: 'งานกราฟิกฟรีแลนซ์', category: 'freelance', date: makeDate(-4, 14), paymentMethod: PaymentMethod.PROMPTPAY },
    { type: TransactionType.EXPENSE, amount: 11500, title: 'ค่าเช่าคอนโด', category: 'housing', date: makeDate(-4, 2), paymentMethod: PaymentMethod.BANK_TRANSFER },
    { type: TransactionType.EXPENSE, amount: 6000, title: 'ออมเงินรายเดือน', category: 'savings', date: makeDate(-4, 3), paymentMethod: PaymentMethod.BANK_TRANSFER },
    { type: TransactionType.EXPENSE, amount: 6900, title: 'ค่าอาหารตลอดเดือน', category: 'food', date: makeDate(-4, 18), paymentMethod: PaymentMethod.PROMPTPAY },
    { type: TransactionType.EXPENSE, amount: 2750, title: 'เดินทางและขนส่ง', category: 'transport', date: makeDate(-4, 22), paymentMethod: PaymentMethod.E_WALLET },
    { type: TransactionType.EXPENSE, amount: 2290, title: 'สาธารณูปโภค', category: 'utilities', date: makeDate(-4, 25), paymentMethod: PaymentMethod.PROMPTPAY },
    { type: TransactionType.EXPENSE, amount: 2800, title: 'บันเทิงและคอนเสิร์ต', category: 'entertainment', date: makeDate(-4, 26), paymentMethod: PaymentMethod.CREDIT_CARD },

    // Month -5
    { type: TransactionType.INCOME, amount: 46000, title: 'เงินเดือนประจำเดือน', category: 'salary', date: makeDate(-5, 1), paymentMethod: PaymentMethod.BANK_TRANSFER },
    { type: TransactionType.INCOME, amount: 3100, title: 'ดอกเบี้ยและปันผล', category: 'investment', date: makeDate(-5, 18), paymentMethod: PaymentMethod.BANK_TRANSFER },
    { type: TransactionType.EXPENSE, amount: 11500, title: 'ค่าเช่าคอนโด', category: 'housing', date: makeDate(-5, 2), paymentMethod: PaymentMethod.BANK_TRANSFER },
    { type: TransactionType.EXPENSE, amount: 6000, title: 'ออมเงินรายเดือน', category: 'savings', date: makeDate(-5, 3), paymentMethod: PaymentMethod.BANK_TRANSFER },
    { type: TransactionType.EXPENSE, amount: 6150, title: 'ค่าอาหารและเครื่องดื่ม', category: 'food', date: makeDate(-5, 16), paymentMethod: PaymentMethod.PROMPTPAY },
    { type: TransactionType.EXPENSE, amount: 2450, title: 'ค่าเดินทาง', category: 'transport', date: makeDate(-5, 19), paymentMethod: PaymentMethod.E_WALLET },
    { type: TransactionType.EXPENSE, amount: 2350, title: 'ค่าน้ำ ไฟ เน็ต', category: 'utilities', date: makeDate(-5, 24), paymentMethod: PaymentMethod.PROMPTPAY },
    { type: TransactionType.EXPENSE, amount: 4100, title: 'ซื้อหนังสือและของใช้ส่วนตัว', category: 'shopping', date: makeDate(-5, 27), paymentMethod: PaymentMethod.CREDIT_CARD },
  ];

  return entries.map((entry, idx) => ({
    ...entry,
    id: `sample_${idx}_${generateId().slice(0, 6)}`,
    createdAt: new Date(`${entry.date}T10:00:00`).toISOString(),
  }));
}

export function loadTransactions(): Transaction[] {
  try {
    const initialized = localStorage.getItem(STORAGE_KEYS.initialized);
    const raw = localStorage.getItem(STORAGE_KEYS.transactions);
    if (!initialized && !raw) {
      const sample = createSampleTransactions();
      saveTransactions(sample);
      localStorage.setItem(STORAGE_KEYS.initialized, 'true');
      return sample;
    }
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveTransactions(transactions: Transaction[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
    localStorage.setItem(STORAGE_KEYS.initialized, 'true');
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadBudgets(): BudgetMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.budgets);
    if (!raw) return { ...DEFAULT_BUDGETS };
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? { ...DEFAULT_BUDGETS, ...parsed } : { ...DEFAULT_BUDGETS };
  } catch {
    return { ...DEFAULT_BUDGETS };
  }
}

export function saveBudgets(budgets: BudgetMap): void {
  try {
    localStorage.setItem(STORAGE_KEYS.budgets, JSON.stringify(budgets));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.settings);
    if (!raw) {
      return { currency: 'THB', theme: ThemeMode.LIGHT };
    }
    const parsed = JSON.parse(raw);
    return {
      currency: parsed.currency || 'THB',
      theme: parsed.theme === ThemeMode.DARK ? ThemeMode.DARK : ThemeMode.LIGHT,
    };
  } catch {
    return { currency: 'THB', theme: ThemeMode.LIGHT };
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
