import React, { useRef } from 'react';
import {
  Database,
  Download,
  HardDrive,
  Moon,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { CURRENCY_CONFIG } from '../constants/categories';
import { AppSettings, BudgetMap, CurrencyCode, ThemeMode, Transaction } from '../types';
import { exportBackupJson, exportTransactionsToCsv } from '../utils/format';

interface SettingsViewProps {
  settings: AppSettings;
  transactions: Transaction[];
  budgets: BudgetMap;
  onUpdateSettings: (next: Partial<AppSettings>) => void;
  onImportBackup: (data: { transactions: Transaction[]; budgets?: BudgetMap }) => void;
  onRequestRestoreSample: () => void;
  onRequestClearAll: () => void;
  onNotify: (text: string, variant?: 'success' | 'error' | 'info') => void;
}

export function SettingsView({
  settings,
  transactions,
  budgets,
  onUpdateSettings,
  onImportBackup,
  onRequestRestoreSample,
  onRequestClearAll,
  onNotify,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || !Array.isArray(parsed.transactions)) {
          onNotify('รูปแบบไฟล์สำรองข้อมูลไม่ถูกต้อง', 'error');
          return;
        }
        onImportBackup({
          transactions: parsed.transactions,
          budgets: parsed.budgets && typeof parsed.budgets === 'object' ? parsed.budgets : undefined,
        });
      } catch {
        onNotify('ไม่สามารถอ่านไฟล์ JSON ได้ กรุณาตรวจสอบไฟล์อีกครั้ง', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="max-w-3xl space-y-6">
      {/* Storage transparency note */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
            <HardDrive className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              พื้นที่จัดเก็บข้อมูลปัจจุบัน: ในเบราว์เซอร์ (Local Storage)
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              ข้อมูลรายรับ-รายจ่ายและงบประมาณทั้งหมดถูกบันทึกไว้ในอุปกรณ์ของคุณโดยตรง
              เนื่องจากยังไม่ได้เปิดใช้งานการเชื่อมต่อ Firebase แนะนำให้สำรองข้อมูลเป็นไฟล์ JSON หรือ CSV เป็นระยะเพื่อป้องกันข้อมูลสูญหาย
            </p>
            <div className="mt-3 text-xs text-slate-500 dark:text-slate-400 font-num">
              จำนวนรายการที่จัดเก็บปัจจุบัน: {transactions.length} รายการ
            </div>
          </div>
        </div>
      </section>

      {/* Preferences */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
        <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">ธีมการแสดงผล</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              สลับระหว่างโหมดสว่างและโหมดมืด
            </p>
          </div>
          <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800 self-start">
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: ThemeMode.LIGHT })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                settings.theme === ThemeMode.LIGHT
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              โหมดสว่าง
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: ThemeMode.DARK })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                settings.theme === ThemeMode.DARK
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              โหมดมืด
            </button>
          </div>
        </div>

        <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">สกุลเงินหลัก</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              สัญลักษณ์สกุลเงินสำหรับแสดงยอดรวมทั้งหมดในแอป
            </p>
          </div>
          <select
            value={settings.currency}
            onChange={(e) => {
              onUpdateSettings({ currency: e.target.value as CurrencyCode });
              onNotify('อัปเดตสกุลเงินหลักเรียบร้อย', 'success');
            }}
            aria-label="เลือกสกุลเงิน"
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:border-teal-500 focus:outline-none self-start sm:self-auto"
          >
            {(Object.keys(CURRENCY_CONFIG) as CurrencyCode[]).map((code) => (
              <option key={code} value={code}>
                {CURRENCY_CONFIG[code].label}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Backup & Export */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Database className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            สำรองและนำเข้าข้อมูล
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => {
              exportTransactionsToCsv(transactions);
              onNotify(`ส่งออกไฟล์ CSV จำนวน ${transactions.length} รายการแล้ว`, 'success');
            }}
            disabled={transactions.length === 0}
            className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            ส่งออก CSV
          </button>

          <button
            type="button"
            onClick={() => {
              exportBackupJson({ exportedAt: new Date().toISOString(), transactions, budgets });
              onNotify('ดาวน์โหลดไฟล์สำรองข้อมูล JSON เรียบร้อย', 'success');
            }}
            className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            สำรองไฟล์ JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            นำเข้าไฟล์ JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>
      </section>

      {/* Danger / Reset zone */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">จัดการข้อมูลเริ่มต้น</h3>
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={onRequestRestoreSample}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            โหลดข้อมูลตัวอย่าง 6 เดือน
          </button>

          <button
            type="button"
            onClick={onRequestClearAll}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-500/10 px-4 py-2.5 text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-100/70 dark:hover:bg-rose-500/20 transition-colors cursor-pointer"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            ล้างรายการทั้งหมด
          </button>
        </div>
      </section>
    </div>
  );
}
