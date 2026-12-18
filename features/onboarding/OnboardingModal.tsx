'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Dumbbell, ArrowLeft, Check } from 'lucide-react';
import type { UserProfile } from '@/types/ironlog';

interface OnboardingModalProps {
  profile: UserProfile;
  onComplete: (payload: Record<string, unknown>) => Promise<void>;
}

export function OnboardingModal({ profile, onComplete }: OnboardingModalProps) {
  const [name, setName] = useState(profile.name === 'ورزشکار آیرون‌لاگ' ? '' : profile.name);
  const [weeklyDays, setWeeklyDays] = useState<number>(profile.weekly_days || 3);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onComplete({
        name: name.trim() || 'ورزشکار آیرون‌لاگ',
        weekly_days: weeklyDays,
        onboarded: true,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSkip = async () => {
    setSaving(true);
    try {
      await onComplete({ onboarded: true });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.22 }}
        className="w-full max-w-md rounded-3xl bg-white dark:bg-[#12161E] border border-slate-200 dark:border-slate-800 p-6 shadow-2xl my-8"
      >
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200/75 dark:border-slate-800/80">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] shadow-md ring-4 ring-[var(--accent-soft)] flex items-center justify-center shrink-0">
              <Dumbbell className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-black tracking-tight text-slate-900 dark:text-white">
                خوش آمدید به آیرون‌لاگ
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                شروع سریع در ۵ ثانیه — جزئیات بیشتر هر زمان از «تنظیمات» قابل ویرایش است.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSkip}
            disabled={saving}
            className="min-h-[34px] px-3 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-xs font-bold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            رد کردن
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <label className="block">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
              نام شما (اختیاری)
            </span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3.5 text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)]"
              placeholder="مثلاً مهدی"
            />
          </label>

          <div>
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-2">
              هدف تمرین هفتگی شما
            </span>
            <div className="grid grid-cols-4 gap-1.5 p-1.5 rounded-2xl bg-slate-100/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800">
              {[3, 4, 5, 6].map((d) => {
                const isSelected = weeklyDays === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setWeeklyDays(d)}
                    aria-pressed={isSelected}
                    className={`min-h-[46px] px-2 rounded-xl flex flex-col items-center justify-center leading-tight transition-all ${
                      isSelected
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] shadow-sm font-black'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-slate-800/80 font-semibold'
                    }`}
                  >
                    <span className="text-sm font-mono-num leading-none">{d}</span>
                    <span className="text-[10px] mt-0.5 opacity-80">روز</span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[48px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg active:scale-[0.99] transition-all"
          >
            <Check className="w-4 h-4" />
            <span>{saving ? 'در حال ورود...' : 'ذخیره و ورود به برنامه'}</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </form>
      </motion.div>
    </div>
  );
}
