'use client';

import React, { useState } from 'react';
import { Check, ShieldAlert, X } from 'lucide-react';
import type { AiGeneratedProgramData, NumberLocale } from '@/types/ironlog';
import { formatNumber } from '@/lib/jalali';

interface AiCoachApprovalModalProps {
  program: AiGeneratedProgramData;
  versionNumber: number;
  locale: NumberLocale;
  busy: boolean;
  onConfirm: (customName: string, activate: boolean) => void;
  onClose: () => void;
}

export function AiCoachApprovalModal({
  program,
  versionNumber,
  locale,
  busy,
  onConfirm,
  onClose,
}: AiCoachApprovalModalProps) {
  const [customName, setCustomName] = useState(program.program_name);
  const [activate, setActivate] = useState(true);

  const totalExercises = program.days.reduce((acc, d) => acc + d.exercises.length, 0);
  const totalWeeklySets = program.days.reduce(
    (acc, d) => acc + d.exercises.reduce((s, ex) => s + ex.sets, 0),
    0
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#131720] border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-5 my-8"
      >
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              تأیید نهایی و ذخیره در برنامه‌ها · نسخه {formatNumber(versionNumber, locale)}
            </span>
            <h3 className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
              آماده ذخیره برنامه هستی؟
            </h3>
          </div>
          <button
            type="button"
            aria-label="بستن"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-3">
            <div className="text-xl font-black text-slate-900 dark:text-white tabular-nums">
              {formatNumber(program.days.length, locale)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">روز تمرین</div>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-3">
            <div className="text-xl font-black text-slate-900 dark:text-white tabular-nums">
              {formatNumber(totalExercises, locale)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">کل حرکات</div>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-3">
            <div className="text-xl font-black text-[var(--accent)] tabular-nums">
              {formatNumber(totalWeeklySets, locale)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">ست هفتگی</div>
          </div>
        </div>

        <label className="block">
          <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
            نام برنامه در کتابخانه برنامه‌ها
          </span>
          <input
            type="text"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3.5 text-sm font-bold"
          />
        </label>

        <button
          type="button"
          onClick={() => setActivate((v) => !v)}
          className="w-full min-h-[48px] px-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 flex items-center justify-between text-right"
        >
          <div>
            <div className="text-xs font-extrabold text-slate-900 dark:text-white">
              فعال‌سازی به‌عنوان برنامه اصلی داشبورد
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              جلسات بعدی تمرینت بر اساس این برنامه پیشنهاد می‌شوند
            </div>
          </div>
          <span
            className={`w-6 h-6 rounded-lg flex items-center justify-center border ${
              activate
                ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                : 'border-slate-300 dark:border-slate-700'
            }`}
          >
            {activate && <Check className="w-4 h-4" />}
          </span>
        </button>

        {program.safety_warnings.length > 0 && (
          <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3.5 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
            <div>
              <div className="font-bold">یادآوری ایمنی</div>
              <p className="mt-0.5">{program.safety_warnings[0]}</p>
            </div>
          </div>
        )}

        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={() => onConfirm(customName, activate)}
            className="flex-1 min-h-[48px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-sm flex items-center justify-center gap-2"
          >
            <Check className="w-4 h-4" />
            <span>{busy ? 'در حال ذخیره...' : 'تأیید و ذخیره نهایی برنامه'}</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="min-h-[48px] px-5 rounded-2xl bg-slate-100 dark:bg-slate-800 text-sm font-bold"
          >
            بازبینی بیشتر
          </button>
        </div>
      </div>
    </div>
  );
}
