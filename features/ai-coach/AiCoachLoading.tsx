'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Brain, CheckCircle2, Dumbbell, ShieldCheck, Sparkles } from 'lucide-react';

const STAGES = [
  'در حال تحلیل هدف و شرایط بدنی تو…',
  'در حال چیدمان روزهای تمرین و سیستم FITT-VP…',
  'در حال انتخاب حرکات امن و جایگزین‌های باشگاهی…',
  'در حال تنظیم برنامه پیشرفت و نکات ریکاوری…',
];

export function AiCoachLoading() {
  const [stageIdx, setStageIdx] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setStageIdx((prev) => (prev < STAGES.length - 1 ? prev + 1 : prev));
    }, 2200);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="w-full space-y-6">
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] p-6 sm:p-8 text-center">
        <motion.div
          animate={{ scale: [1, 1.06, 1] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          className="w-16 h-16 mx-auto rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent)]/40 flex items-center justify-center"
        >
          <Brain className="w-8 h-8 text-[var(--accent)]" />
        </motion.div>

        <h2 className="text-xl font-black text-slate-900 dark:text-white mt-5">
          مربی هوشمند در حال طراحی برنامه اختصاصی توست
        </h2>
        <p className="text-sm font-bold text-[var(--accent)] mt-2">{STAGES[stageIdx]}</p>

        <div className="mt-6 max-w-md mx-auto space-y-2.5 text-right">
          {STAGES.map((label, idx) => {
            const done = idx < stageIdx;
            const active = idx === stageIdx;
            return (
              <div
                key={label}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-xs transition-colors ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] font-bold text-slate-900 dark:text-white'
                    : done
                    ? 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                    : 'border-slate-100 dark:border-slate-800/50 text-slate-400'
                }`}
              >
                {done ? (
                  <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
                ) : active ? (
                  <Sparkles className="w-4 h-4 text-[var(--accent)] shrink-0" />
                ) : idx === 2 ? (
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                ) : (
                  <Dumbbell className="w-4 h-4 shrink-0" />
                )}
                <span>{label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Skeleton Preview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2].map((n) => (
          <div
            key={n}
            className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] p-5 space-y-3"
          >
            <div className="h-4 w-28 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="h-6 w-48 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="space-y-2 pt-2">
              <div className="h-10 rounded-xl bg-slate-100 dark:bg-slate-900 animate-pulse" />
              <div className="h-10 rounded-xl bg-slate-100 dark:bg-slate-900 animate-pulse" />
              <div className="h-10 rounded-xl bg-slate-100 dark:bg-slate-900 animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
