'use client';

import React, { useState } from 'react';
import { X, Timer, Play, Pause, RotateCcw, Calculator, Disc } from 'lucide-react';
import { calculateBarbellPlates, calculateEpley1RM, unitShortLabel } from '@/lib/fitness-math';
import { formatNumber } from '@/lib/jalali';
import type { NumberLocale, WeightUnit } from '@/types/ironlog';

interface GymToolsModalProps {
  isOpen: boolean;
  onClose: () => void;
  unit: WeightUnit;
  locale: NumberLocale;
  timerRemaining: number | null;
  timerDuration: number;
  timerRunning: boolean;
  onStartTimer: (sec: number) => void;
  onPauseTimer: () => void;
  onResetTimer: () => void;
}

const LOAD_PERCENTAGES = [95, 90, 85, 80, 75, 70, 65, 60] as const;

export function GymToolsModal({
  isOpen,
  onClose,
  unit,
  locale,
  timerRemaining,
  timerDuration,
  timerRunning,
  onStartTimer,
  onPauseTimer,
  onResetTimer,
}: GymToolsModalProps) {
  const [tab, setTab] = useState<'one_rm' | 'plates' | 'timer'>('one_rm');

  // Plate calculator state
  const [calcUnit, setCalcUnit] = useState<WeightUnit>(unit);
  const [targetWeight, setTargetWeight] = useState<string>(unit === 'kg' ? '80' : '185');
  const [barWeight, setBarWeight] = useState<number>(unit === 'kg' ? 20 : 45);

  // 1RM calculator state
  const [rmWeight, setRmWeight] = useState<string>(unit === 'kg' ? '60' : '135');
  const [rmReps, setRmReps] = useState<string>('8');

  if (!isOpen) return null;

  const displaySec = timerRemaining ?? timerDuration;
  const mins = Math.floor(displaySec / 60);
  const secs = displaySec % 60;

  const platesResult = calculateBarbellPlates(
    Number(targetWeight) || 0,
    barWeight,
    calcUnit
  );

  const estimated1RM = calculateEpley1RM(Number(rmWeight) || 0, Number(rmReps) || 0);

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#131720] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-black text-slate-900 dark:text-white">ابزار و محاسبه‌گر 1RM</h3>
          <button
            type="button"
            aria-label="بستن"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tool Tabs */}
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-900 mb-5">
          <button
            type="button"
            onClick={() => setTab('one_rm')}
            className={`min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
              tab === 'one_rm'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500'
            }`}
          >
            <Calculator className="w-4 h-4" />
            <span>محاسبه‌گر 1RM</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('plates')}
            className={`min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
              tab === 'plates'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500'
            }`}
          >
            <Disc className="w-4 h-4" />
            <span>پلیت هالتر</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('timer')}
            className={`min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
              tab === 'timer'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500'
            }`}
          >
            <Timer className="w-4 h-4" />
            <span>تایمر استراحت</span>
          </button>
        </div>

        {/* Rest Timer */}
        {tab === 'timer' && (
          <div className="space-y-5 text-center">
            <div className="py-6 rounded-3xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800">
              <div className="text-5xl font-black font-mono-num text-slate-900 dark:text-white tracking-wider">
                {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
              </div>
              <p className="text-xs text-slate-500 mt-2">
                {timerRunning ? 'تایمر در حال شمارش معکوس...' : 'آماده شروع استراحت بین ست‌ها'}
              </p>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {[45, 60, 90, 120, 150, 180, 240, 300].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onStartTimer(s)}
                  className={`min-h-[42px] rounded-xl text-xs font-mono-num font-bold border transition-colors ${
                    timerDuration === s
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-slate-900 dark:text-white'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                  }`}
                >
                  {s >= 60 ? `${s / 60} دقیقه` : `${s} ث`}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => (timerRunning ? onPauseTimer() : onStartTimer(displaySec || 90))}
                className="flex-1 min-h-[48px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-sm flex items-center justify-center gap-2"
              >
                {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                <span>{timerRunning ? 'توقف' : 'شروع تایمر'}</span>
              </button>
              <button
                type="button"
                onClick={() => onStartTimer(Math.max(10, displaySec + 15))}
                className="min-h-[48px] px-4 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs font-bold"
              >
                +۱۵ ث
              </button>
              <button
                type="button"
                onClick={onResetTimer}
                aria-label="ریست تایمر"
                className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-2xl border border-slate-200 dark:border-slate-700"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Barbell Plate Calculator */}
        {tab === 'plates' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-semibold text-slate-500">وزنه هدف ({unitShortLabel(calcUnit)})</span>
                <input
                  type="number"
                  inputMode="decimal"
                  step="1.25"
                  value={targetWeight}
                  onChange={(e) => setTargetWeight(e.target.value)}
                  className="mt-1 w-full min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-base font-mono-num font-bold"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-slate-500">وزن میله هالتر</span>
                <select
                  value={barWeight}
                  onChange={(e) => setBarWeight(Number(e.target.value))}
                  className="mt-1 w-full min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm font-mono-num"
                >
                  {calcUnit === 'kg' ? (
                    <>
                      <option value={20}>۲۰ کیلو (استاندارد)</option>
                      <option value={15}>۱۵ کیلو (زنانه/تکنیک)</option>
                      <option value={10}>۱۰ کیلو (لاری / EZ)</option>
                    </>
                  ) : (
                    <>
                      <option value={45}>45 lb (استاندارد)</option>
                      <option value={35}>35 lb</option>
                      <option value={25}>25 lb</option>
                    </>
                  )}
                </select>
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setCalcUnit('kg');
                  setBarWeight(20);
                  setTargetWeight('80');
                }}
                className={`flex-1 min-h-[40px] rounded-xl text-xs font-bold border ${
                  calcUnit === 'kg'
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                کیلوگرم (kg)
              </button>
              <button
                type="button"
                onClick={() => {
                  setCalcUnit('lb');
                  setBarWeight(45);
                  setTargetWeight('185');
                }}
                className={`flex-1 min-h-[40px] rounded-xl text-xs font-bold border ${
                  calcUnit === 'lb'
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                پوند (lb)
              </button>
            </div>

            {/* Visual Barbell Sleeve */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>چیدمان دیسک در هر طرف میله:</span>
                <span className="font-mono-num font-bold text-slate-900 dark:text-white">
                  مجموع: {formatNumber(platesResult.loadedTotal, locale)} {unitShortLabel(calcUnit)}
                </span>
              </div>

              {platesResult.perSide.length === 0 ? (
                <div className="py-4 text-center text-xs text-slate-500">
                  بدون نیاز به صفحه اضافی (فقط میله خالی).
                </div>
              ) : (
                <>
                  {/* Visual Plate Bar */}
                  <div className="h-24 flex items-center justify-center gap-1.5 overflow-x-auto py-2" dir="ltr">
                    <div className="w-12 h-3 bg-slate-400 rounded-l-md shrink-0" />
                    {platesResult.perSide.flatMap((item, idx) =>
                      Array.from({ length: item.count }).map((_, cIdx) => {
                        const heightPx = Math.max(40, Math.min(82, 36 + item.plate * 1.8));
                        return (
                          <div
                            key={`${idx}-${cIdx}`}
                            style={{ height: `${heightPx}px`, backgroundColor: item.color }}
                            className="w-6 rounded-md border border-black/20 flex items-center justify-center text-[10px] font-mono-num font-black text-slate-950 shadow-sm shrink-0"
                          >
                            {item.plate}
                          </div>
                        );
                      })
                    )}
                    <div className="w-8 h-4 bg-slate-500 rounded-r-md shrink-0" />
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
                    {platesResult.perSide.map((p) => (
                      <span
                        key={p.plate}
                        className="font-mono-num font-bold text-slate-800 dark:text-slate-200"
                      >
                        {formatNumber(p.count, locale)} × {formatNumber(p.plate, locale)}{' '}
                        {unitShortLabel(calcUnit)}
                      </span>
                    ))}
                  </div>
                </>
              )}

              {!platesResult.isExact && (
                <p className="text-xs text-amber-500">
                  اختلاف باقیمانده: {formatNumber(platesResult.remainder, locale)} {unitShortLabel(calcUnit)}
                </p>
              )}
            </div>
          </div>
        )}

        {/* 1RM & Training Load Percentage Calculator */}
        {tab === 'one_rm' && (
          <div className="space-y-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              وزنه و تعداد تکرار آخرین تمرین را وارد کنید تا بیشینه ۱ تکرار (1RM) و وزنه‌های پیشنهادی جلسه بعد محاسبه شود.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-semibold text-slate-500">
                  وزنه زده‌شده ({unitShortLabel(unit)})
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  min={0}
                  value={rmWeight}
                  onChange={(e) => setRmWeight(e.target.value)}
                  className="mt-1 w-full min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-base font-mono-num font-bold"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-slate-500">تعداد تکرار</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={30}
                  value={rmReps}
                  onChange={(e) => setRmReps(e.target.value)}
                  className="mt-1 w-full min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-base font-mono-num font-bold"
                />
              </label>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-center">
              <div className="text-xs text-slate-500">تخمین 1RM (فرمول اپلی)</div>
              <div className="mt-1 text-3xl font-black font-mono-num text-[var(--accent)]">
                {formatNumber(estimated1RM, locale, 1)}{' '}
                <span className="text-base">{unitShortLabel(unit)}</span>
              </div>
            </div>

            {estimated1RM > 0 && (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-900/70 text-[11px] font-bold text-slate-500 flex items-center justify-between">
                  <span>درصد 1RM</span>
                  <span>وزنه پیشنهادی ({unitShortLabel(unit)})</span>
                </div>
                <div className="grid grid-cols-2 divide-x divide-x-reverse divide-y divide-slate-100 dark:divide-slate-800">
                  {LOAD_PERCENTAGES.map((pct) => {
                    const load = Math.round(((estimated1RM * pct) / 100) * 2) / 2;
                    return (
                      <div
                        key={pct}
                        className="px-3.5 py-2.5 flex items-center justify-between text-xs"
                      >
                        <span className="font-bold text-slate-500 font-mono-num">
                          {formatNumber(pct, locale)}٪
                        </span>
                        <span className="font-mono-num font-black text-slate-900 dark:text-white">
                          {formatNumber(load, locale, 1)} {unitShortLabel(unit)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
