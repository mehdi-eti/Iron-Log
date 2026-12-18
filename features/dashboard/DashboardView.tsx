'use client';

import React from 'react';
import { motion } from 'motion/react';
import {
  Flame,
  Play,
  Trophy,
  TrendingUp,
  BookOpen,
  History,
  ArrowUpLeft,
  AlertCircle,
  Calculator,
  Sparkles,
  Wand2,
  NotebookText,
  ClipboardPaste,
  TrendingDown,
  Minus,
} from 'lucide-react';
import type { BootstrapPayload, TrainingDay } from '@/types/ironlog';
import type { AppTab } from '@/components/shared/AppShell';
import { AnimatedNumber } from '@/components/shared/AnimatedNumber';
import { ProgressRing } from '@/components/shared/ProgressRing';
import { convertFromKg, unitLabel } from '@/lib/fitness-math';
import { formatDate, formatNumber, getTodayISO } from '@/lib/jalali';

interface DashboardViewProps {
  data: BootstrapPayload;
  onNavigate: (tab: AppTab) => void;
  onStartDayWorkout: (day: TrainingDay) => void;
  onOpenTools: () => void;
  onOpenNotes: (day: TrainingDay | null, mode?: 'generate' | 'parse') => void;
  onInspectExercise: (exerciseId: number) => void;
}

export function DashboardView({
  data,
  onNavigate,
  onStartDayWorkout,
  onOpenTools,
  onOpenNotes,
  onInspectExercise,
}: DashboardViewProps) {
  const { profile, analytics, goals } = data;
  const activeProgram = data.programs.find((p) => p.is_active) ?? data.programs[0];
  const nextDay = analytics.next_day ?? activeProgram?.days[0] ?? null;

  const weeklyProgressPct = Math.min(
    100,
    Math.round((analytics.sessions_this_week / Math.max(1, analytics.weekly_target)) * 100)
  );

  const displayWeeklyVolume = Math.round(convertFromKg(analytics.weekly_volume_kg, profile.unit));
  const maxBarVolume = Math.max(
    1,
    ...analytics.weekly_volume_series.map((w) => convertFromKg(w.volumeKg, profile.unit))
  );

  const todayDisplay = formatDate(getTodayISO(), profile.calendar_type, profile.number_locale, 'long');

  return (
    <div className="w-full space-y-6">
      {/* Header Greeting */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3"
      >
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{todayDisplay}</p>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white mt-1">
            سلام، {profile.name}
          </h1>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>برنامه فعال:</span>
          <span className="font-bold text-slate-900 dark:text-slate-100">
            {activeProgram?.name ?? 'انتخاب نشده'}
          </span>
        </div>
      </motion.section>

      {/* Primary Hero Next-Workout Card + Weekly Ring */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.02 }}
          className="lg:col-span-7 rounded-3xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#131720] p-6 flex flex-col justify-between shadow-sm"
        >
          <div>
            <div className="flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
              <span>جلسه پیشنهادی بعدی</span>
              <span>
                {nextDay
                  ? `${formatNumber(nextDay.exercises.length, profile.number_locale)} حرکت`
                  : 'بدون روز'}
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-2 leading-snug">
              {nextDay ? nextDay.name : 'برنامه تمرینی بسازید'}
            </h2>
            {nextDay && (
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5">
                عضلات هدف: {nextDay.muscle_groups}
              </p>
            )}

            {nextDay && nextDay.exercises.length > 0 && (
              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
                {nextDay.exercises.slice(0, 6).map((pe, idx) => (
                  <div
                    key={pe.id}
                    className="flex items-center justify-between text-xs py-1 border-b border-slate-100/70 dark:border-slate-800/40"
                  >
                    <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {formatNumber(idx + 1, profile.number_locale)}. {pe.exercise?.name_fa}
                    </span>
                    <span className="font-mono-num text-slate-500 dark:text-slate-400 shrink-0 mr-2">
                      {formatNumber(pe.target_sets, profile.number_locale)}×{pe.target_reps}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            {nextDay ? (
              <>
                <button
                  type="button"
                  onClick={() => onStartDayWorkout(nextDay)}
                  className="flex-1 sm:flex-none min-h-[48px] px-5 py-3 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-sm flex items-center justify-center gap-2 shadow-md hover:opacity-95 active:scale-[0.98] transition-all whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>ثبت تمرین امروز (در خانه)</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenNotes(nextDay, 'generate')}
                  className="min-h-[48px] px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 hover:border-[var(--accent)] transition-colors whitespace-nowrap"
                >
                  <NotebookText className="w-4 h-4 text-[var(--accent)]" />
                  <span>گرفتن نوت باشگاه</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenNotes(nextDay, 'parse')}
                  className="min-h-[48px] px-3.5 py-3 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center justify-center gap-1.5 hover:border-[var(--accent)] transition-colors whitespace-nowrap"
                >
                  <ClipboardPaste className="w-4 h-4 text-[var(--accent)]" />
                  <span>ورود نتایج از نوت</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('programs')}
                  className="min-h-[48px] px-5 py-3 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-sm"
                >
                  ساخت دستی برنامه
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('ai-coach')}
                  className="min-h-[48px] px-5 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 font-bold text-sm flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4 text-[var(--accent)]" />
                  <span>ساخت با مربی AI</span>
                </button>
              </>
            )}
          </div>
        </motion.section>

        {/* Weekly Target & Streak Card */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.06 }}
          className="lg:col-span-5 rounded-3xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#131720] p-6 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                هدف جلسات این هفته
              </span>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="text-3xl font-black text-slate-900 dark:text-white tabular-nums">
                  {formatNumber(analytics.sessions_this_week, profile.number_locale)}
                </span>
                <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                  از {formatNumber(analytics.weekly_target, profile.number_locale)} جلسه
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {analytics.streak_status_message}
              </p>
            </div>
            <ProgressRing
              progress={weeklyProgressPct}
              size={92}
              strokeWidth={9}
              label={`${formatNumber(weeklyProgressPct, profile.number_locale)}٪`}
              sublabel="هفته"
            />
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80 grid grid-cols-2 gap-4">
            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <Flame className="w-3.5 h-3.5 text-orange-500" />
                <span>استریک فعال</span>
              </div>
              <div className="mt-1 text-xl font-black text-slate-900 dark:text-white tabular-nums">
                <AnimatedNumber value={analytics.streak_days} locale={profile.number_locale} suffix="جلسه متوالی" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <TrendingUp className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>کل تمرینات</span>
              </div>
              <div className="mt-1 text-xl font-black text-slate-900 dark:text-white tabular-nums">
                <AnimatedNumber value={analytics.total_sessions} locale={profile.number_locale} suffix="جلسه" />
              </div>
            </div>
          </div>
        </motion.section>
      </div>

      {/* 3 Metric KPI Row */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
        className="grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#131720] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">حجم تمرین این هفته</div>
          <div className="mt-2 text-2xl font-black text-slate-900 dark:text-white tabular-nums">
            <AnimatedNumber
              value={displayWeeklyVolume}
              locale={profile.number_locale}
              suffix={unitLabel(profile.unit)}
            />
          </div>
          <div className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
            {analytics.volume_change_pct !== 0
              ? `${analytics.volume_change_pct > 0 ? '+' : ''}${formatNumber(
                  analytics.volume_change_pct,
                  profile.number_locale
                )}٪ نسبت به هفته قبل`
              : 'مقایسه با هفته گذشته پس از ثبت جلسه'}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#131720] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">رکوردهای شخصی ثبت‌شده</div>
          <div className="mt-2 text-2xl font-black text-slate-900 dark:text-white tabular-nums">
            <AnimatedNumber
              value={data.personalRecords.length}
              locale={profile.number_locale}
              suffix="حرکت"
            />
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {analytics.recent_prs[0]
              ? `آخرین PR: ${analytics.recent_prs[0].exercise_name_fa}`
              : 'اولین رکورد خود را ثبت کنید'}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#131720] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">اهداف فعال</div>
          <div className="mt-2 text-2xl font-black text-slate-900 dark:text-white tabular-nums">
            <AnimatedNumber
              value={goals.filter((g) => g.status === 'active').length}
              locale={profile.number_locale}
              suffix="هدف"
            />
          </div>
          <button
            type="button"
            onClick={() => onNavigate('progress')}
            className="mt-1 text-xs font-bold text-[var(--accent)] hover:underline inline-flex items-center gap-1"
          >
            <span>مدیریت اهداف و چالش‌ها</span>
            <ArrowUpLeft className="w-3.5 h-3.5" />
          </button>
        </div>
      </motion.section>

      {/* Weekly Volume Chart + Quick Tools & Shortcuts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.16 }}
          className="lg:col-span-7 rounded-3xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#131720] p-6"
        >
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                روند حجم تمرین ۶ هفته اخیر
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                مجموع وزنه × تکرار در هفته ({unitLabel(profile.unit)})
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className="text-xs font-bold text-[var(--accent)] hover:underline"
            >
              تحلیل کامل
            </button>
          </div>

          <div className="h-44 flex items-end gap-3 pt-4">
            {analytics.weekly_volume_series.map((item, i) => {
              const val = Math.round(convertFromKg(item.volumeKg, profile.unit));
              const hPct = val > 0 ? Math.max(12, Math.round((val / maxBarVolume) * 100)) : 6;
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                    {val > 0 ? formatNumber(val, profile.number_locale, 0) : '۰'}
                  </span>
                  <div className="w-full max-w-[44px] h-28 flex items-end bg-slate-100 dark:bg-slate-800/60 rounded-xl overflow-hidden">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${hPct}%` }}
                      transition={{ duration: 0.5, delay: i * 0.05 }}
                      className={`w-full rounded-t-xl ${
                        val > 0 ? 'bg-[var(--accent)]' : 'bg-slate-300 dark:bg-slate-700/50'
                      }`}
                    />
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-full">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </motion.section>

        {/* Quick Shortcuts */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.2 }}
          className="lg:col-span-5 rounded-3xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#131720] p-6 flex flex-col justify-between"
        >
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white mb-4">
              دسترسی سریع
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onNavigate('progress')}
                className="min-h-[64px] p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-[var(--accent)] text-right flex flex-col justify-between transition-colors"
              >
                <TrendingUp className="w-5 h-5 text-[var(--accent)]" />
                <span className="text-xs font-bold text-slate-900 dark:text-white mt-2">
                  روند پیشرفت حرکات
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('exercises')}
                className="min-h-[64px] p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-[var(--accent)] text-right flex flex-col justify-between transition-colors"
              >
                <BookOpen className="w-5 h-5 text-[var(--accent)]" />
                <span className="text-xs font-bold text-slate-900 dark:text-white mt-2">
                  کتابخانه {formatNumber(data.exercises.length, profile.number_locale)} حرکت
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="min-h-[64px] p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-[var(--accent)] text-right flex flex-col justify-between transition-colors"
              >
                <History className="w-5 h-5 text-[var(--accent)]" />
                <span className="text-xs font-bold text-slate-900 dark:text-white mt-2">
                  تقویم و تاریخچه
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenTools}
                className="min-h-[64px] p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-[var(--accent)] text-right flex flex-col justify-between transition-colors"
              >
                <Calculator className="w-5 h-5 text-[var(--accent)]" />
                <span className="text-xs font-bold text-slate-900 dark:text-white mt-2">
                  1RM و چیدمان پلیت
                </span>
              </button>
            </div>
          </div>

          {/* Plateau or Recent PR Spotlight */}
          {analytics.plateau_alerts.length > 0 ? (
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-start gap-2.5 text-xs text-amber-600 dark:text-amber-400">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">{analytics.plateau_alerts[0].exercise_name_fa}: </span>
                <span>{analytics.plateau_alerts[0].suggestion_text}</span>
              </div>
            </div>
          ) : analytics.recent_prs.length > 0 ? (
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <Trophy className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <span className="font-bold">{analytics.recent_prs[0].exercise_name_fa}</span>
              </div>
              <span className="font-mono-num font-bold text-[var(--accent)]">
                {formatNumber(
                  convertFromKg(analytics.recent_prs[0].max_weight_kg, profile.unit),
                  profile.number_locale
                )}{' '}
                {unitLabel(profile.unit)}
              </span>
            </div>
          ) : null}
        </motion.section>
      </div>

      {/* Per-Exercise Progression Status */}
      {analytics.exercise_progressions && analytics.exercise_progressions.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, delay: 0.21 }}
          className="rounded-3xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#131720] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                وضعیت پیشرفت حرکات اخیر
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                مقایسه آخرین جلسه هر حرکت با جلسه قبل‌تر (برای دیدن نمودار کامل کلیک کنید)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className="text-xs font-bold text-[var(--accent)] hover:underline whitespace-nowrap shrink-0"
            >
              مشاهده همه ({formatNumber(analytics.exercise_progressions.length, profile.number_locale)})
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {analytics.exercise_progressions.slice(0, 6).map((ep) => {
              const latestDisplay = convertFromKg(ep.latest_max_weight_kg, profile.unit);
              const deltaDisplay = convertFromKg(Math.abs(ep.weight_delta_kg), profile.unit);
              const trendMeta =
                ep.trend === 'improving'
                  ? {
                      label: 'در حال پیشرفت',
                      cls: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
                      Icon: TrendingUp,
                    }
                  : ep.trend === 'declining'
                    ? {
                        label: 'کاهش عملکرد',
                        cls: 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/30',
                        Icon: TrendingDown,
                      }
                    : ep.trend === 'plateau'
                      ? {
                          label: 'ثابت مانده',
                          cls: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/30',
                          Icon: Minus,
                        }
                      : {
                          label: 'ثبت اول',
                          cls: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700',
                          Icon: TrendingUp,
                        };
              const TrendIcon = trendMeta.Icon;

              return (
                <button
                  key={ep.exercise_id}
                  type="button"
                  onClick={() => onInspectExercise(ep.exercise_id)}
                  className="text-right p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 hover:border-[var(--accent)] transition-all space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {ep.primary_muscle} · {formatNumber(ep.sessions_count, profile.number_locale)} جلسه
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 ${trendMeta.cls}`}
                    >
                      <TrendIcon className="w-3 h-3" />
                      <span>{trendMeta.label}</span>
                    </span>
                  </div>

                  <div className="text-sm font-black text-slate-900 dark:text-white truncate">
                    {ep.exercise_name_fa}
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200/70 dark:border-slate-800/70">
                    <span className="font-mono-num font-bold text-slate-800 dark:text-slate-200" dir="ltr">
                      {formatNumber(latestDisplay, profile.number_locale)} {unitLabel(profile.unit)} ×{' '}
                      {formatNumber(ep.latest_reps_at_max, profile.number_locale)}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {ep.prev_max_weight_kg !== null
                        ? ep.weight_delta_kg > 0
                          ? `+${formatNumber(deltaDisplay, profile.number_locale)} ${unitLabel(profile.unit)}`
                          : ep.weight_delta_kg < 0
                            ? `-${formatNumber(deltaDisplay, profile.number_locale)} ${unitLabel(profile.unit)}`
                            : 'هم‌وزنه با قبل'
                        : formatDate(ep.latest_date, profile.calendar_type, profile.number_locale, 'short')}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </motion.section>
      )}

      {/* AI Smart Coach Featured Card */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, delay: 0.22 }}
        className="rounded-3xl border border-[var(--accent)]/40 bg-white dark:bg-[#131720] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-sm"
      >
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent)]/35 flex items-center justify-center shrink-0">
            <Sparkles className="w-6 h-6 text-[var(--accent)]" />
          </div>
          <div>
            <div className="text-xs font-bold text-[var(--accent)]">
              مربی هوشمند و برنامه‌ساز AI
            </div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-0.5">
              برنامه‌ات را با AI بساز یا اصلاح کن
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed max-w-2xl">
              با چند سؤال سریع (یا فرم تخصصی)، یک برنامه علمی متناسب با پروفایل و تجهیزاتت دریافت کن و با گفتگو اصلاحش کن.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('ai-coach')}
          className="min-h-[48px] px-6 py-3 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-sm flex items-center justify-center gap-2 shadow-md hover:opacity-95 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
        >
          <Wand2 className="w-4 h-4" />
          <span>شروع طراحی برنامه</span>
        </button>
      </motion.section>
    </div>
  );
}
