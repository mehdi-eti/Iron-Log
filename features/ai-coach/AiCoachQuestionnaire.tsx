'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronRight,
  ChevronLeft,
  Sparkles,
  ShieldAlert,
  HelpCircle,
  Check,
  Wand2,
  RotateCcw,
  Zap,
  SlidersHorizontal,
  UserCheck,
} from 'lucide-react';
import type {
  AiExperienceDuration,
  AiGender,
  AiLocationType,
  AiMusclePriorityItem,
  AiProfileInput,
  NumberLocale,
  UserProfile,
} from '@/types/ironlog';
import { formatNumber } from '@/lib/jalali';

interface AiCoachQuestionnaireProps {
  initialProfile: AiProfileInput;
  userProfile: UserProfile;
  locale: NumberLocale;
  savingProfile: boolean;
  onSaveProfile: (next: AiProfileInput) => void;
  onSubmitGenerate: (finalProfile: AiProfileInput) => void;
  onCancelToPreview?: () => void;
  hasExistingPreview?: boolean;
}

const STEPS = [
  { id: 1, title: 'اطلاعات پایه', subtitle: 'شرایط بدنی، زمان و محل تمرین' },
  { id: 2, title: 'هدف تمرین', subtitle: 'هدف اصلی و حداکثر ۲ هدف فرعی' },
  { id: 3, title: 'سابقه و سطح', subtitle: 'تجربه حرکات و تجهیزات' },
  { id: 4, title: 'محدودیت‌ها و درد', subtitle: 'ایمنی مفاصل و شرایط پزشکی' },
  { id: 5, title: 'عضلات اولویت‌دار', subtitle: 'تمرکز بیشتر یا کمتر روی عضلات' },
  { id: 6, title: 'ترجیح حرکات', subtitle: 'علایق، تجهیزات ناموجود و سبک' },
  { id: 7, title: 'ریکاوری و سبک زندگی', subtitle: 'خواب، استرس و هوازی' },
];

const WEEKDAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه'];

const PRIMARY_GOALS = [
  'افزایش حجم عضلانی (هایپرتروفی)',
  'افزایش قدرت بدنی',
  'چربی‌سوزی و حفظ عضله',
  'تناسب اندام عمومی',
  'استقامت عضلانی',
  'بهبود فرم بدن و پوسچر',
  'آمادگی برای ورزش دیگر',
  'بازگشت به تمرین بعد از وقفه',
  'افزایش وزن اصولی',
  'کاهش وزن اصولی',
  'تمرکز روی عضلات خاص',
];

const COMPOUND_MOVES = [
  'اسکات (Squat)',
  'ددلیفت (Deadlift)',
  'پرس سینه (Bench Press)',
  'پرس سرشانه (Overhead Press)',
  'بارفیکس / لت پول‌داون (Pull-up / Lat Pulldown)',
];

const EQUIPMENT_LIST = ['هالتر', 'دمبل', 'دستگاه و سیم‌کش', 'وزن بدن', 'کش ورزشی'];

const BODY_AREAS = ['گردن', 'شانه', 'آرنج', 'مچ', 'کمر', 'لگن', 'زانو', 'مچ پا', 'هیچکدام'];

const ISSUE_TYPES = [
  'درد فعلی',
  'آسیب قدیمی',
  'محدودیت حرکتی',
  'جراحی قبلی',
  'ناراحتی هنگام حرکت خاص',
];

const MEDICAL_FLAGS = [
  'هیچکدام',
  'درد شدید یا تیرکشنده',
  'بی‌حسی یا گزگز اندام',
  'تورم مفصل',
  'بیماری قلبی یا فشار خون بالا',
  'بارداری',
  'مشکل دیسک یا ستون فقرات',
];

const MUSCLE_GROUPS = [
  'سینه',
  'پشت و زیربغل',
  'سرشانه',
  'جلو بازو',
  'پشت بازو',
  'چهارسر پا',
  'همسترینگ و باسن',
  'ساق پا',
  'شکم و میان‌تنه',
];

const CARDIO_OPTIONS = ['ندارد', 'تردمیل / پیاده‌روی سریع', 'دوچرخه ثابت', 'طناب', 'هوازی گروهی / HIIT'];

const AI_COACH_DRAFT_KEY = 'ironlog_ai_coach_form_draft_v1';

interface StoredAiCoachDraft {
  mode?: 'quick' | 'detailed';
  step: number;
  form: Partial<AiProfileInput>;
  updatedAt: string;
}

const EXPERIENCE_LABELS: Record<AiExperienceDuration, string> = {
  beginner: 'تازه‌کار',
  under_6m: 'کمتر از ۶ ماه',
  '6_to_12m': '۶ تا ۱۲ ماه',
  '1_to_3y': '۱ تا ۳ سال',
  over_3y: 'بیش از ۳ سال',
};

function mapUserExperience(level: UserProfile['experience_level']): AiExperienceDuration {
  if (level === 'beginner') return 'beginner';
  if (level === 'advanced') return '1_to_3y';
  return '6_to_12m';
}

function mergeProfileDefaults(base: AiProfileInput, userProfile: UserProfile): AiProfileInput {
  return {
    ...base,
    age: userProfile.age ?? base.age,
    height_cm: userProfile.height_cm || base.height_cm,
    weight_kg: userProfile.weight_kg || base.weight_kg,
    days_per_week: Math.min(6, Math.max(2, userProfile.weekly_days || base.days_per_week)),
    experience_duration: mapUserExperience(userProfile.experience_level),
  };
}

function readAiCoachDraft(): StoredAiCoachDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(AI_COACH_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredAiCoachDraft;
    if (parsed && parsed.form && typeof parsed.form === 'object') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function AiCoachQuestionnaire({
  initialProfile,
  userProfile,
  locale,
  savingProfile,
  onSaveProfile,
  onSubmitGenerate,
  onCancelToPreview,
  hasExistingPreview,
}: AiCoachQuestionnaireProps) {
  const [initialDraft] = useState<StoredAiCoachDraft | null>(() => readAiCoachDraft());
  const [formMode, setFormMode] = useState<'quick' | 'detailed'>(() =>
    initialDraft?.mode === 'detailed' ? 'detailed' : 'quick'
  );
  const [overrideProfileOpen, setOverrideProfileOpen] = useState(false);
  const [step, setStep] = useState<number>(() =>
    initialDraft &&
    typeof initialDraft.step === 'number' &&
    initialDraft.step >= 1 &&
    initialDraft.step <= STEPS.length
      ? initialDraft.step
      : 1
  );
  const [form, setForm] = useState<AiProfileInput>(() => {
    const synced = mergeProfileDefaults(initialProfile, userProfile);
    return initialDraft ? { ...synced, ...initialDraft.form } : synced;
  });
  const [draftRestored, setDraftRestored] = useState<boolean>(() => Boolean(initialDraft));

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const payload: StoredAiCoachDraft = {
        mode: formMode,
        step,
        form,
        updatedAt: new Date().toISOString(),
      };
      window.localStorage.setItem(AI_COACH_DRAFT_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [formMode, step, form]);

  const handleResetDraft = () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(AI_COACH_DRAFT_KEY);
    }
    setForm(mergeProfileDefaults(initialProfile, userProfile));
    setStep(1);
    setOverrideProfileOpen(false);
    setDraftRestored(false);
  };

  const updateForm = (patch: Partial<AiProfileInput>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  };

  const hasSafetyRedFlags = useMemo(() => {
    const flags = form.medical_flags.filter((f) => f !== 'هیچکدام');
    const severeIssues = form.issue_types.filter((t) => t === 'درد فعلی' || t === 'جراحی قبلی');
    const text = `${form.pain_custom_note} ${form.avoid_movements}`.toLowerCase();
    const keywordMatch = ['درد شدید', 'بی‌حسی', 'قلبی', 'باردار', 'دیسک', 'جراحی', 'تورم'].some((k) =>
      text.includes(k)
    );
    return flags.length > 0 || severeIssues.length > 0 || keywordMatch;
  }, [form.medical_flags, form.issue_types, form.pain_custom_note, form.avoid_movements]);

  const handleStepChange = (nextStep: number) => {
    onSaveProfile(form);
    setStep(nextStep);
  };

  const handleSuggestForCurrentStep = () => {
    let patch: Partial<AiProfileInput> = {};
    if (step === 1) {
      patch = {
        days_per_week: 4,
        session_duration_min: 60,
        available_weekdays: ['شنبه', 'دوشنبه', 'چهارشنبه', 'پنج‌شنبه'],
        location: 'full_gym',
      };
    } else if (step === 2) {
      patch = {
        primary_goal: 'افزایش حجم عضلانی (هایپرتروفی)',
        secondary_goals: ['بهبود قدرت بدنی', 'تناسب اندام عمومی'],
      };
    } else if (step === 3) {
      patch = {
        had_structured_program: 'no',
        training_style_preference: 'balanced',
        equipment_experience: ['دمبل', 'دستگاه و سیم‌کش'],
      };
    } else if (step === 4) {
      patch = {
        affected_areas: ['هیچکدام'],
        issue_types: [],
        medical_flags: ['هیچکدام'],
      };
    } else if (step === 5) {
      patch = {
        priority_muscles: [
          { muscle: 'سینه', level: 'high' },
          { muscle: 'پشت و زیربغل', level: 'high' },
          { muscle: 'سرشانه', level: 'medium' },
        ],
      };
    } else if (step === 6) {
      patch = {
        weight_vs_reps_preference: 'moderate_hypertrophy',
        program_complexity: form.experience_duration === 'beginner' ? 'simple' : 'standard',
      };
    } else if (step === 7) {
      patch = {
        sleep_hours: '۷ تا ۸ ساعت',
        stress_level: 'moderate',
        daily_activity: 'moderate',
        cardio_days_per_week: 2,
        cardio_preference: 'تردمیل / پیاده‌روی سریع',
      };
    }
    const next = { ...form, ...patch };
    setForm(next);
    onSaveProfile(next);
  };

  const toggleMulti = (arr: string[], item: string, maxItems?: number): string[] => {
    if (arr.includes(item)) return arr.filter((x) => x !== item);
    if (maxItems && arr.length >= maxItems) {
      return [...arr.slice(1), item];
    }
    return [...arr, item];
  };

  const togglePriorityMuscle = (muscle: string) => {
    const exists = form.priority_muscles.find((m) => m.muscle === muscle);
    if (!exists) {
      updateForm({
        priority_muscles: [...form.priority_muscles, { muscle, level: 'high' }],
      });
    } else {
      updateForm({
        priority_muscles: form.priority_muscles.filter((m) => m.muscle !== muscle),
      });
    }
  };

  const setMusclePriorityLevel = (muscle: string, level: AiMusclePriorityItem['level']) => {
    updateForm({
      priority_muscles: form.priority_muscles.map((m) =>
        m.muscle === muscle ? { ...m, level } : m
      ),
    });
  };

  const progressPct = Math.round((step / STEPS.length) * 100);
  const currentStepInfo = STEPS[step - 1];

  const handleFinalSubmit = () => {
    onSaveProfile(form);
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(AI_COACH_DRAFT_KEY);
    }
    onSubmitGenerate(form);
  };

  return (
    <div className="w-full space-y-5">
      {/* Mode Selector + Synced Profile Summary */}
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setFormMode('quick')}
              className={`min-h-[40px] px-4 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
                formMode === 'quick'
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)] shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>طراحی سریع (۴ سوال)</span>
            </button>
            <button
              type="button"
              onClick={() => setFormMode('detailed')}
              className={`min-h-[40px] px-4 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all ${
                formMode === 'detailed'
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)] shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>حالت تخصصی (۷ مرحله)</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {formMode === 'detailed' && (
              <button
                type="button"
                onClick={handleSuggestForCurrentStep}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-[var(--accent)] flex items-center gap-1.5 whitespace-nowrap"
              >
                <HelpCircle className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>پیشنهاد بده</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleResetDraft}
              title="بازنشانی پیش‌نویس فرم"
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>بازنشانی</span>
            </button>
            {hasExistingPreview && onCancelToPreview && (
              <button
                type="button"
                onClick={onCancelToPreview}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold whitespace-nowrap"
              >
                بازگشت به پیش‌نمایش
              </button>
            )}
          </div>
        </div>

        {/* Auto-synced profile banner */}
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-slate-600 dark:text-slate-300">
            <UserCheck className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <span className="font-bold text-slate-900 dark:text-white">خوانده‌شده از پروفایل:</span>
            <span className="font-mono-num">
              {form.age ? `سن ${formatNumber(form.age, locale)}` : 'سن نامشخص'} · قد{' '}
              {formatNumber(form.height_cm || 175, locale)} · وزن{' '}
              {formatNumber(form.weight_kg || 75, locale)} کیلو · سابقه{' '}
              {EXPERIENCE_LABELS[form.experience_duration]} ·{' '}
              {formatNumber(form.days_per_week, locale)} روز/هفته
            </span>
          </div>
          <button
            type="button"
            onClick={() => setOverrideProfileOpen((v) => !v)}
            className="text-[11px] font-bold text-[var(--accent)] hover:underline whitespace-nowrap"
          >
            {overrideProfileOpen ? 'بستن ویرایش موقت' : 'تغییر موقت برای این برنامه'}
          </button>
        </div>

        {overrideProfileOpen && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="block">
              <span className="text-[11px] font-bold text-slate-500">سن (سال)</span>
              <input
                type="number"
                min={14}
                max={85}
                value={form.age ?? ''}
                onChange={(e) => updateForm({ age: e.target.value ? Number(e.target.value) : null })}
                className="mt-1 w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-xs font-mono-num"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-bold text-slate-500">قد (سانتی‌متر)</span>
              <input
                type="number"
                min={120}
                max={230}
                value={form.height_cm ?? ''}
                onChange={(e) =>
                  updateForm({ height_cm: e.target.value ? Number(e.target.value) : null })
                }
                className="mt-1 w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-xs font-mono-num"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-bold text-slate-500">وزن فعلی (کیلو)</span>
              <input
                type="number"
                min={35}
                max={220}
                step="0.5"
                value={form.weight_kg ?? ''}
                onChange={(e) =>
                  updateForm({ weight_kg: e.target.value ? Number(e.target.value) : null })
                }
                className="mt-1 w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-xs font-mono-num"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-bold text-slate-500">سابقه بدنسازی</span>
              <select
                value={form.experience_duration}
                onChange={(e) =>
                  updateForm({ experience_duration: e.target.value as AiExperienceDuration })
                }
                className="mt-1 w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-2 text-xs font-bold"
              >
                {Object.entries(EXPERIENCE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        {formMode === 'detailed' && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    گام {formatNumber(step, locale)} از {formatNumber(STEPS.length, locale)}
                  </span>
                  <span>·</span>
                  <span>
                    {savingProfile
                      ? 'در حال ذخیره در سرور...'
                      : draftRestored
                        ? 'پیش‌نویس فرم از مرورگر بازیابی شد'
                        : 'ذخیره خودکار فعال'}
                  </span>
                </div>
                <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-0.5">
                  {currentStepInfo.title} —{' '}
                  <span className="text-xs font-normal text-slate-500">{currentStepInfo.subtitle}</span>
                </h2>
              </div>
            </div>

            <div className="space-y-2">
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <motion.div
                  className="h-full bg-[var(--accent)] rounded-full"
                  initial={false}
                  animate={{ width: `${progressPct}%` }}
                  transition={{ duration: 0.25 }}
                />
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {STEPS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleStepChange(s.id)}
                    className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                      s.id === step
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                        : s.id < step
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                          : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                    }`}
                  >
                    {formatNumber(s.id, locale)}. {s.title}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {/* QUICK 4-QUESTION MODE */}
      {formMode === 'quick' && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] p-5 sm:p-6 space-y-6">
            {/* Q1: Primary Goal */}
            <div>
              <span className="text-xs font-extrabold text-slate-900 dark:text-white block mb-2.5">
                ۱. هدف اصلی تو از این برنامه چیست؟
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {PRIMARY_GOALS.slice(0, 6).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => updateForm({ primary_goal: g })}
                    className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold text-right flex items-center justify-between transition-colors ${
                      form.primary_goal === g
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                    }`}
                  >
                    <span>{g}</span>
                    {form.primary_goal === g && <Check className="w-4 h-4 shrink-0" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Q2: Location + Days + Session Duration */}
            <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <span className="text-xs font-extrabold text-slate-900 dark:text-white block">
                ۲. محل تمرین، تعداد روز و زمان هر جلسه
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {(
                  [
                    { id: 'full_gym', label: 'باشگاه کامل' },
                    { id: 'limited_gym', label: 'تجهیزات محدود' },
                    { id: 'home_dumbbells', label: 'خانه با دمبل' },
                    { id: 'home_bodyweight', label: 'بدون تجهیزات' },
                    { id: 'outdoor', label: 'فضای باز' },
                  ] as { id: AiLocationType; label: string }[]
                ).map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => updateForm({ location: loc.id })}
                    className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold transition-colors ${
                      form.location === loc.id
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                    }`}
                  >
                    {loc.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <span className="text-[11px] font-bold text-slate-500 block mb-1.5">
                    روزهای تمرین در هفته
                  </span>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[2, 3, 4, 5, 6].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => updateForm({ days_per_week: d })}
                        className={`min-h-[40px] rounded-xl border text-xs font-bold ${
                          form.days_per_week === d
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                        }`}
                      >
                        {formatNumber(d, locale)} روز
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-slate-500 block mb-1.5">
                    زمان هر جلسه (دقیقه)
                  </span>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[30, 45, 60, 75, 90].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => updateForm({ session_duration_min: m })}
                        className={`min-h-[40px] rounded-xl border text-xs font-bold ${
                          form.session_duration_min === m
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                        }`}
                      >
                        {formatNumber(m, locale)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Q3: Priority Muscles */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <span className="text-xs font-extrabold text-slate-900 dark:text-white block mb-2.5">
                ۳. تمرکز بیشتر روی کدام عضلات باشد؟ (اختیاری)
              </span>
              <div className="flex flex-wrap gap-2">
                {MUSCLE_GROUPS.map((muscle) => {
                  const active = form.priority_muscles.some((m) => m.muscle === muscle);
                  return (
                    <button
                      key={muscle}
                      type="button"
                      onClick={() => togglePriorityMuscle(muscle)}
                      className={`min-h-[38px] px-3.5 rounded-xl border text-xs font-bold transition-colors ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-slate-900 dark:text-white'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {muscle}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Q4: Pain / Limitations / Notes */}
            <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <span className="text-xs font-extrabold text-slate-900 dark:text-white block">
                ۴. محدودیت، درد مفصلی یا نکته خاصی داری؟ (اختیاری)
              </span>
              <div className="flex flex-wrap gap-2">
                {BODY_AREAS.map((area) => {
                  const active = form.affected_areas.includes(area);
                  return (
                    <button
                      key={area}
                      type="button"
                      onClick={() => {
                        if (area === 'هیچکدام') {
                          updateForm({ affected_areas: ['هیچکدام'], issue_types: [] });
                        } else {
                          const filtered = form.affected_areas.filter((a) => a !== 'هیچکدام');
                          const next = toggleMulti(filtered, area);
                          updateForm({
                            affected_areas: next.length === 0 ? ['هیچکدام'] : next,
                          });
                        }
                      }}
                      className={`min-h-[38px] px-3 rounded-xl border text-xs font-bold transition-colors ${
                        active
                          ? area === 'هیچکدام'
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                            : 'border-amber-500 bg-amber-500/15 text-amber-900 dark:text-amber-200'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                      }`}
                    >
                      {area}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                value={form.pain_custom_note}
                onChange={(e) => updateForm({ pain_custom_note: e.target.value })}
                placeholder="مثلاً: زانودرد خفیف، دستگاه اسمیت نداریم، بیشتر دمبل می‌خواهم..."
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3.5 text-sm"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleFinalSubmit}
            className="w-full min-h-[52px] px-6 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-black text-sm flex items-center justify-center gap-2 shadow-lg active:scale-[0.99] transition-all"
          >
            <Wand2 className="w-4 h-4" />
            <span>ساخت فوری برنامه هوشمند با AI</span>
            <Sparkles className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* DETAILED 7-STEP MODE */}
      {formMode === 'detailed' && (
        <>
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] p-5 sm:p-6 space-y-6"
            >
              {step === 1 && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block">
                      <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                        وزن هدف (اختیاری - کیلوگرم)
                      </span>
                      <input
                        type="number"
                        min={35}
                        max={220}
                        step="0.5"
                        placeholder="مثلاً ۷۸"
                        value={form.target_weight_kg ?? ''}
                        onChange={(e) =>
                          updateForm({
                            target_weight_kg: e.target.value ? Number(e.target.value) : null,
                          })
                        }
                        className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm font-mono-num"
                      />
                    </label>

                    <div>
                      <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-1.5">
                        جنسیت
                      </span>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { id: 'male', label: 'مرد' },
                            { id: 'female', label: 'زن' },
                            { id: 'prefer_not_to_say', label: 'ترجیحاً نگویم' },
                          ] as { id: AiGender; label: string }[]
                        ).map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => updateForm({ gender: g.id })}
                            className={`min-h-[44px] px-2 rounded-xl border text-xs font-bold transition-colors ${
                              form.gender === g.id
                                ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                                : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                            }`}
                          >
                            {g.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-2">
                    تعداد روز تمرین در هفته
                  </span>
                  <div className="grid grid-cols-5 gap-2">
                    {[2, 3, 4, 5, 6].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => updateForm({ days_per_week: d })}
                        className={`min-h-[44px] rounded-xl border text-xs font-bold ${
                          form.days_per_week === d
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                        }`}
                      >
                        {formatNumber(d, locale)} روز
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-2">
                    زمان هر جلسه (دقیقه)
                  </span>
                  <div className="grid grid-cols-5 gap-2">
                    {[30, 45, 60, 75, 90].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => updateForm({ session_duration_min: m })}
                        className={`min-h-[44px] rounded-xl border text-xs font-bold ${
                          form.session_duration_min === m
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                        }`}
                      >
                        {formatNumber(m, locale)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-2">
                  روزهای آزاد هفته (اختیاری)
                </span>
                <div className="flex flex-wrap gap-2">
                  {WEEKDAYS.map((wd) => {
                    const active = form.available_weekdays.includes(wd);
                    return (
                      <button
                        key={wd}
                        type="button"
                        onClick={() =>
                          updateForm({
                            available_weekdays: toggleMulti(form.available_weekdays, wd),
                          })
                        }
                        className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-bold transition-colors ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                        }`}
                      >
                        {wd}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-2">
                  محل و تجهیزات تمرین
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'full_gym', label: 'باشگاه کامل' },
                      { id: 'limited_gym', label: 'باشگاه با تجهیزات محدود' },
                      { id: 'home_dumbbells', label: 'خانه با دمبل و کش' },
                      { id: 'home_bodyweight', label: 'خانه بدون تجهیزات' },
                      { id: 'outdoor', label: 'فضای باز / پارک' },
                    ] as { id: AiLocationType; label: string }[]
                  ).map((loc) => (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => updateForm({ location: loc.id })}
                      className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold text-right transition-colors ${
                        form.location === loc.id
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                      }`}
                    >
                      {loc.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  سایر / توضیح دلخواه درباره شرایط پایه (اختیاری)
                </span>
                <input
                  type="text"
                  value={form.basic_custom_note}
                  onChange={(e) => updateForm({ basic_custom_note: e.target.value })}
                  placeholder="مثلاً: فقط صبح‌ها تمرین می‌کنم یا در خانه میز شیب‌دار هم دارم..."
                  className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3.5 text-sm"
                />
              </label>
            </>
          )}

          {step === 2 && (
            <>
              <div>
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-2">
                  هدف اصلی تو از این برنامه چیست؟ (۱ گزینه)
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {PRIMARY_GOALS.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => updateForm({ primary_goal: g })}
                      className={`min-h-[44px] px-3.5 rounded-xl border text-xs font-bold text-right flex items-center justify-between transition-colors ${
                        form.primary_goal === g
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                      }`}
                    >
                      <span>{g}</span>
                      {form.primary_goal === g && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-2">
                  حداکثر ۲ هدف فرعی انتخاب کن (اختیاری — انتخاب‌شده:{' '}
                  {formatNumber(form.secondary_goals.length, locale)} از ۲)
                </span>
                <div className="flex flex-wrap gap-2">
                  {PRIMARY_GOALS.filter((g) => g !== form.primary_goal).map((g) => {
                    const active = form.secondary_goals.includes(g);
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() =>
                          updateForm({
                            secondary_goals: toggleMulti(form.secondary_goals, g, 2),
                          })
                        }
                        className={`min-h-[40px] px-3 rounded-xl border text-xs font-bold transition-colors ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                        }`}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="block">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  سایر / توضیح دلخواه درباره هدفت (اختیاری)
                </span>
                <textarea
                  rows={2}
                  value={form.goals_custom_note}
                  onChange={(e) => updateForm({ goals_custom_note: e.target.value })}
                  placeholder="مثلاً: می‌خواهم تا ۳ ماه آینده فرم بالاتنه‌ام پرتر شود و در عین حال چربی شکم کم شود..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-3 text-sm"
                />
              </label>
            </>
          )}

          {step === 3 && (
            <>
              <div>
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-2">
                  آیا قبلاً برنامه تمرینی منظم داشته‌ای؟
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'yes', label: 'بله، منظم تمرین کرده‌ام' },
                      { id: 'no', label: 'خیر، تجربه‌ای نداشتم' },
                      { id: 'unsure', label: 'پراکنده و نامنظم' },
                    ] as { id: AiProfileInput['had_structured_program']; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateForm({ had_structured_program: opt.id })}
                      className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold ${
                        form.had_structured_program === opt.id
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-2">
                  وضعیت وقفه تمرینی اخیر
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    'وقفه نداشته‌ام / تمرین منظم',
                    'وقفه ۱ تا ۳ ماهه',
                    'وقفه ۳ تا ۶ ماهه',
                    'بیش از ۶ ماه دوری از تمرین',
                  ].map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => updateForm({ break_duration: b })}
                      className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold ${
                        form.break_duration === b
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-2">
                  با تکنیک کدام حرکات پایه آشنا هستی؟ (چندگزینه‌ای)
                </span>
                <div className="flex flex-wrap gap-2">
                  {COMPOUND_MOVES.map((m) => {
                    const active = form.compound_familiarity.includes(m);
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() =>
                          updateForm({
                            compound_familiarity: toggleMulti(form.compound_familiarity, m),
                          })
                        }
                        className={`min-h-[40px] px-3 rounded-xl border text-xs font-bold ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                        }`}
                      >
                        {m}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-2">
                    ترجیح بین وزنه آزاد یا دستگاه
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'free_weights', label: 'بیشتر وزنه آزاد' },
                        { id: 'machines', label: 'بیشتر دستگاه' },
                        { id: 'balanced', label: 'ترکیب متعادل' },
                        { id: 'unsure', label: 'پیشنهاد مربی' },
                      ] as { id: AiProfileInput['training_style_preference']; label: string }[]
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => updateForm({ training_style_preference: s.id })}
                        className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold ${
                          form.training_style_preference === s.id
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-2">
                    تجهیزاتی که تجربه کار با آن‌ها را داری
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {EQUIPMENT_LIST.map((eq) => {
                      const active = form.equipment_experience.includes(eq);
                      return (
                        <button
                          key={eq}
                          type="button"
                          onClick={() =>
                            updateForm({
                              equipment_experience: toggleMulti(form.equipment_experience, eq),
                            })
                          }
                          className={`min-h-[40px] px-3 rounded-xl border text-xs font-bold ${
                            active
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                          }`}
                        >
                          {eq}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <label className="block">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  سایر / توضیح دلخواه درباره سابقه تمرینی (اختیاری)
                </span>
                <input
                  type="text"
                  value={form.history_custom_note}
                  onChange={(e) => updateForm({ history_custom_note: e.target.value })}
                  placeholder="مثلاً: قبلاً ۲ سال کار با وزن بدن انجام می‌دادم..."
                  className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3.5 text-sm"
                />
              </label>
            </>
          )}

          {step === 4 && (
            <>
              {hasSafetyRedFlags && (
                <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 flex items-start gap-3 text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                  <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-amber-500" />
                  <div>
                    <div className="font-extrabold">توصیه مهم ایمنی و سلامتی</div>
                    <p className="mt-1">
                      چون درد فعلی، آسیب، سابقه جراحی یا شرایط پزشکی خاص را انتخاب یا یادداشت کردی، مربی هوشمند حرکات پرفشار روی آن ناحیه را حذف یا محدود می‌کند. با این حال این برنامه جایگزین معاینه پزشکی نیست و در صورت درد شدید، بی‌حسی یا محدودیت جدی حتماً پیش از شروع با پزشک یا فیزیوتراپیست مشورت کن.
                    </p>
                  </div>
                </div>
              )}

              <div>
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-2">
                  آیا در بخش خاصی از بدن درد یا محدودیت داری؟ (چندگزینه‌ای)
                </span>
                <div className="flex flex-wrap gap-2">
                  {BODY_AREAS.map((area) => {
                    const active = form.affected_areas.includes(area);
                    return (
                      <button
                        key={area}
                        type="button"
                        onClick={() => {
                          if (area === 'هیچکدام') {
                            updateForm({ affected_areas: ['هیچکدام'], issue_types: [] });
                          } else {
                            const filtered = form.affected_areas.filter((a) => a !== 'هیچکدام');
                            const next = toggleMulti(filtered, area);
                            updateForm({
                              affected_areas: next.length === 0 ? ['هیچکدام'] : next,
                            });
                          }
                        }}
                        className={`min-h-[42px] px-3.5 rounded-xl border text-xs font-bold transition-colors ${
                          active
                            ? area === 'هیچکدام'
                              ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                              : 'border-amber-500 bg-amber-500/15 text-amber-900 dark:text-amber-200'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                        }`}
                      >
                        {area}
                      </button>
                    );
                  })}
                </div>
              </div>

              {!form.affected_areas.includes('هیچکدام') && (
                <div>
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-2">
                    نوع مشکل یا محدودیت در این نواحی
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {ISSUE_TYPES.map((t) => {
                      const active = form.issue_types.includes(t);
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() =>
                            updateForm({ issue_types: toggleMulti(form.issue_types, t) })
                          }
                          className={`min-h-[40px] px-3 rounded-xl border text-xs font-bold ${
                            active
                              ? 'border-amber-500 bg-amber-500/15'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                          }`}
                        >
                          {t}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-2">
                  وضعیت پزشکی یا علائم مهم (برای ایمنی طراحی برنامه)
                </span>
                <div className="flex flex-wrap gap-2">
                  {MEDICAL_FLAGS.map((flag) => {
                    const active = form.medical_flags.includes(flag);
                    return (
                      <button
                        key={flag}
                        type="button"
                        onClick={() => {
                          if (flag === 'هیچکدام') {
                            updateForm({ medical_flags: ['هیچکدام'] });
                          } else {
                            const withoutNone = form.medical_flags.filter((f) => f !== 'هیچکدام');
                            const next = toggleMulti(withoutNone, flag);
                            updateForm({
                              medical_flags: next.length === 0 ? ['هیچکدام'] : next,
                            });
                          }
                        }}
                        className={`min-h-[40px] px-3 rounded-xl border text-xs font-bold ${
                          active
                            ? flag === 'هیچکدام'
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                              : 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                        }`}
                      >
                        {flag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="block">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  کدام حرکات را نباید یا نمی‌توانی انجام بدهی؟
                </span>
                <input
                  type="text"
                  value={form.avoid_movements}
                  onChange={(e) => updateForm({ avoid_movements: e.target.value })}
                  placeholder="مثلاً: ددلیفت سنگین، اسکات عمیق، پرس سرشانه از پشت گردن..."
                  className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3.5 text-sm"
                />
              </label>

              <label className="block">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  سایر / توضیح آزاد درباره درد یا محدودیت بدنی (اختیاری)
                </span>
                <textarea
                  rows={2}
                  value={form.pain_custom_note}
                  onChange={(e) => updateForm({ pain_custom_note: e.target.value })}
                  placeholder="هر جزئیاتی که به ایمنی بیشتر کمکت می‌کند اینجا بنویس..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-3 text-sm"
                />
              </label>
            </>
          )}

          {step === 5 && (
            <>
              <div>
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-2">
                  کدام عضلات را می‌خواهی در اولویت قرار دهی یا کمتر تمرین بدهی؟
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {MUSCLE_GROUPS.map((muscle) => {
                    const selected = form.priority_muscles.find((m) => m.muscle === muscle);
                    return (
                      <div
                        key={muscle}
                        className={`rounded-2xl border p-3 transition-colors ${
                          selected
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => togglePriorityMuscle(muscle)}
                            className="flex-1 text-right text-xs font-extrabold text-slate-900 dark:text-white min-h-[36px]"
                          >
                            {muscle}
                          </button>
                          <button
                            type="button"
                            onClick={() => togglePriorityMuscle(muscle)}
                            className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold ${
                              selected
                                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                                : 'bg-white dark:bg-slate-800 text-slate-500'
                            }`}
                          >
                            {selected ? 'انتخاب شد' : 'افزودن'}
                          </button>
                        </div>

                        {selected && (
                          <div className="mt-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/60 grid grid-cols-3 gap-1.5">
                            {(
                              [
                                { id: 'high', label: 'اولویت بالا' },
                                { id: 'medium', label: 'متوسط' },
                                { id: 'low', label: 'کمتر تمرین بده' },
                              ] as { id: AiMusclePriorityItem['level']; label: string }[]
                            ).map((lvl) => (
                              <button
                                key={lvl.id}
                                type="button"
                                onClick={() => setMusclePriorityLevel(muscle, lvl.id)}
                                className={`min-h-[32px] rounded-lg text-[11px] font-bold ${
                                  selected.level === lvl.id
                                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                                    : 'bg-white/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                                }`}
                              >
                                {lvl.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <label className="block">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  سایر / توضیح دلخواه درباره اولویت عضلانی (اختیاری)
                </span>
                <input
                  type="text"
                  value={form.muscles_custom_note}
                  onChange={(e) => updateForm({ muscles_custom_note: e.target.value })}
                  placeholder="مثلاً: تمرکز بیشتر روی نشر جانب و سرشانه میانی، حجم پاها کم نشود..."
                  className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3.5 text-sm"
                />
              </label>
            </>
          )}

          {step === 6 && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    حرکاتی که دوست داری در برنامه باشد
                  </span>
                  <input
                    type="text"
                    value={form.liked_movements}
                    onChange={(e) => updateForm({ liked_movements: e.target.value })}
                    placeholder="مثلاً: پرس بالاسینه دمبل، بارفیکس، نشر جانب..."
                    className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3.5 text-sm"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    حرکاتی که دوست نداری یا اذیتت می‌کنند
                  </span>
                  <input
                    type="text"
                    value={form.disliked_movements}
                    onChange={(e) => updateForm({ disliked_movements: e.target.value })}
                    placeholder="مثلاً: لانگز پیاده‌روی، برپی، دیپ..."
                    className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3.5 text-sm"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  دستگاه‌ها یا تجهیزات ناموجود در باشگاه / خانه
                </span>
                <input
                  type="text"
                  value={form.unavailable_equipment}
                  onChange={(e) => updateForm({ unavailable_equipment: e.target.value })}
                  placeholder="مثلاً: دستگاه هاک اسکات نداریم، اسمیت نداریم..."
                  className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3.5 text-sm"
                />
              </label>

              <div>
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-2">
                  سبک تکرار و فشار تمرینی
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'heavy_low_rep', label: 'وزنه سنگین و تکرار کمتر' },
                      { id: 'moderate_hypertrophy', label: 'متعادل عضله‌ساز (۸-۱۲)' },
                      { id: 'higher_rep_endurance', label: 'تکرار بالاتر و پمپ بیشتر' },
                      { id: 'balanced', label: 'ترکیب قدرت و حجم' },
                    ] as { id: AiProfileInput['weight_vs_reps_preference']; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateForm({ weight_vs_reps_preference: opt.id })}
                      className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold ${
                        form.weight_vs_reps_preference === opt.id
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-2">
                  ساختار و پیچیدگی برنامه
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'simple', label: 'ساده و سرراست' },
                      { id: 'standard', label: 'استاندارد و علمی' },
                      { id: 'advanced', label: 'تخصصی و پیشرفته' },
                    ] as { id: AiProfileInput['program_complexity']; label: string }[]
                  ).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => updateForm({ program_complexity: c.id })}
                      className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold ${
                        form.program_complexity === c.id
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  سایر / توضیح دلخواه درباره ترجیح حرکات (اختیاری)
                </span>
                <input
                  type="text"
                  value={form.preferences_custom_note}
                  onChange={(e) => updateForm({ preferences_custom_note: e.target.value })}
                  placeholder="مثلاً: سوپرست بازو دوست دارم..."
                  className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3.5 text-sm"
                />
              </label>
            </>
          )}

          {step === 7 && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-2">
                    میانگین خواب شبانه
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {['کمتر از ۶ ساعت', '۶ تا ۷ ساعت', '۷ تا ۸ ساعت', 'بیش از ۸ ساعت'].map((sl) => (
                      <button
                        key={sl}
                        type="button"
                        onClick={() => updateForm({ sleep_hours: sl })}
                        className={`min-h-[42px] px-2 rounded-xl border text-[11px] font-bold ${
                          form.sleep_hours === sl
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                        }`}
                      >
                        {sl}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-2">
                    سطح استرس یا خستگی روزانه
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'low', label: 'کم' },
                        { id: 'moderate', label: 'متوسط' },
                        { id: 'high', label: 'زیاد' },
                      ] as { id: AiProfileInput['stress_level']; label: string }[]
                    ).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => updateForm({ stress_level: st.id })}
                        className={`min-h-[42px] rounded-xl border text-xs font-bold ${
                          form.stress_level === st.id
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-2">
                    تحرک شغلی و روزمره
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'sedentary', label: 'نشسته' },
                        { id: 'moderate', label: 'متعادل' },
                        { id: 'active', label: 'پرتحرک' },
                      ] as { id: AiProfileInput['daily_activity']; label: string }[]
                    ).map((act) => (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => updateForm({ daily_activity: act.id })}
                        className={`min-h-[42px] rounded-xl border text-xs font-bold ${
                          form.daily_activity === act.id
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                        }`}
                      >
                        {act.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-2">
                    چند روز در هفته تمرین هوازی می‌خواهی؟
                  </span>
                  <div className="grid grid-cols-5 gap-2">
                    {[0, 1, 2, 3, 4].map((cd) => (
                      <button
                        key={cd}
                        type="button"
                        onClick={() => updateForm({ cardio_days_per_week: cd })}
                        className={`min-h-[44px] rounded-xl border text-xs font-bold ${
                          form.cardio_days_per_week === cd
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                        }`}
                      >
                        {cd === 0 ? '۰' : `${formatNumber(cd, locale)} روز`}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-2">
                    علاقه به نوع هوازی
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {CARDIO_OPTIONS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => updateForm({ cardio_preference: c })}
                        className={`min-h-[40px] px-3 rounded-xl border text-xs font-bold ${
                          form.cardio_preference === c
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <label className="block">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  توضیح سبک زندگی، رژیم یا مکمل‌های مصرفی (صرفاً جهت اطلاع مربی — اختیاری)
                </span>
                <textarea
                  rows={2}
                  value={form.lifestyle_custom_note}
                  onChange={(e) => updateForm({ lifestyle_custom_note: e.target.value })}
                  placeholder="مثلاً: کراتین و پروتئین وی مصرف می‌کنم و رژیم کم‌کالری دارم..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-3 text-sm"
                />
              </label>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Bottom Step Navigation */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={() => (step > 1 ? handleStepChange(step - 1) : onCancelToPreview?.())}
          disabled={step === 1 && !hasExistingPreview}
          className="min-h-[48px] px-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] text-sm font-bold flex items-center gap-2 disabled:opacity-40 whitespace-nowrap"
        >
          <ChevronRight className="w-4 h-4" />
          <span>{step > 1 ? 'مرحله قبل' : 'انصراف'}</span>
        </button>

        {step < STEPS.length ? (
          <button
            type="button"
            onClick={() => handleStepChange(step + 1)}
            className="min-h-[48px] px-6 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-sm flex items-center gap-2 shadow-sm active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <span>مرحله بعد</span>
            <ChevronLeft className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleFinalSubmit}
            className="min-h-[48px] px-6 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-sm flex items-center gap-2 shadow-md active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <Wand2 className="w-4 h-4" />
            <span>ساخت برنامه هوشمند با AI</span>
            <Sparkles className="w-4 h-4" />
          </button>
        )}
      </div>
        </>
      )}
    </div>
  );
}
