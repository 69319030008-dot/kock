export enum TransactionType {
  INCOME = 'income',
  EXPENSE = 'expense',
}

export enum PaymentMethod {
  BANK_TRANSFER = 'bank_transfer',
  CASH = 'cash',
  CREDIT_CARD = 'credit_card',
  PROMPTPAY = 'promptpay',
  E_WALLET = 'e_wallet',
}

export enum AppView {
  OVERVIEW = 'overview',
  TRANSACTIONS = 'transactions',
  ANALYTICS = 'analytics',
  BUDGETS = 'budgets',
  SETTINGS = 'settings',
}

export enum ThemeMode {
  LIGHT = 'light',
  DARK = 'dark',
}

export type CurrencyCode = 'THB' | 'USD' | 'EUR' | 'JPY';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  title: string;
  category: string;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  note?: string;
  createdAt: string; // ISO string
}

export interface CategoryMeta {
  id: string;
  label: string;
  type: TransactionType;
  color: string;
  icon: string;
  defaultBudget?: number;
}

export type BudgetMap = Record<string, number>;

export interface AppSettings {
  currency: CurrencyCode;
  theme: ThemeMode;
}

export interface ToastMessage {
  id: string;
  text: string;
  variant: 'success' | 'error' | 'info';
}
