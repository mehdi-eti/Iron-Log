'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  Edit3,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Repeat,
  Trash2,
  X,
  ArrowRight,
  Flame,
  Info,
} from 'lucide-react';
import type {
  AiExerciseAlternative,
  AiGeneratedExercise,
  AiProgramVersion,
  NumberLocale,
} from '@/types/ironlog';
import { formatNumber } from '@/lib/jalali';

interface AiCoachPreviewProps {
  versions: AiProgramVersion[];
  currentVersionNumber: number;
  locale: NumberLocale;
  busy: boolean;
  onSelectVersion: (versionNumber: number) => void;
  onUndoVersion: () => void;
  onOpenChatMobile: () => void;
  onOpenApprovalModal: () => void;
  onRegenerate: () => void;
  onEditQuestions: () => void;
  onCancelDraft: () => void;
}

export function AiCoachPreview({
  versions,
  currentVersionNumber,
  locale,
  busy,
  onSelectVersion,
  onUndoVersion,
  onOpenChatMobile,
  onOpenApprovalModal,
  onRegenerate,
  onEditQuestions,
  onCancelDraft,
}: AiCoachPreviewProps) {
  const activeVersion =
    versions.find((v) => v.version_number === currentVersionNumber) ??
    versions[versions.length - 1];
  const program = activeVersion.program_data;

  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [expandedExKey, setExpandedExKey] = useState<string | null>(null);
  const [altModalExercise, setAltModalExercise] = useState<AiGeneratedExercise | null>(null);
  const [guideTab, setGuideTab] = useState<'fitt' | 'progression' | 'recovery'>('fitt');

  const safeDayIdx = Math.min(selectedDayIdx, Math.max(0, program.days.length - 1));
  const currentDay = program.days[safeDayIdx] ?? program.days[0];
  const maxCoverageSets = Math.max(
    1,
    ...(program.muscle_coverage?.map((m) => m.weekly_sets) ?? [1])
  );

  const canUndo =
    versions.length > 1 && activeVersion.version_number > versions[0].version_number;

  return (
    <div className="space-y-4 sm:space-y-5 pb-24 lg:pb-0">
      {/* Top Program Summary Header */}
      <div className="rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] p-4 sm:p-6 space-y-4">
        <div className="flex flex-col gap-3.5 sm:gap-4">
          <div className="w-full">
            <div className="text-[11px] font-bold text-[var(--accent)]">
              پیش‌نمایش تأییدنشده
            </div>
            <h2 className="w-full text-lg sm:text-2xl font-black text-slate-900 dark:text-white mt-1 leading-snug">
              {program.program_name}
            </h2>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1.5 tabular-nums">
              <span className="font-semibold text-slate-700 dark:text-slate-300">{program.system_label_fa}</span>
              <span aria-hidden="true">·</span>
              <span>{formatNumber(program.days_per_week, locale)} روز در هفته</span>
              <span aria-hidden="true">·</span>
              <span>{formatNumber(program.session_duration_min, locale)} دقیقه</span>
              <span aria-hidden="true">·</span>
              <span>{formatNumber(program.duration_weeks, locale)} هفته</span>
            </div>
            <p className="w-full text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
              {program.goal_summary}
            </p>
          </div>

          <div className="w-full grid grid-cols-[1fr_1fr_44px] sm:flex sm:flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenApprovalModal}
              disabled={busy}
              className="hidden lg:inline-flex min-h-[44px] px-5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-xs items-center gap-2 shadow-sm hover:opacity-95 whitespace-nowrap"
            >
              <Check className="w-4 h-4" />
              <span>تأیید و ذخیره برنامه</span>
            </button>
            <button
              type="button"
              onClick={onEditQuestions}
              disabled={busy}
              className="min-h-[44px] sm:min-h-[40px] px-3 sm:px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 hover:border-[var(--accent)] whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>ویرایش پاسخ‌ها</span>
            </button>
            <button
              type="button"
              onClick={onRegenerate}
              disabled={busy}
              className="min-h-[44px] sm:min-h-[40px] px-3 sm:px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 hover:border-[var(--accent)] whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>بازتولید</span>
            </button>
            <button
              type="button"
              onClick={onCancelDraft}
              disabled={busy}
              aria-label="لغو پیش‌نویس"
              className="min-h-[44px] min-w-[44px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-rose-500 hover:bg-rose-500/10"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Version History & Undo Bar */}
        <div className="pt-3.5 sm:pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
            {versions.map((v) => {
              const isSelected = v.version_number === activeVersion.version_number;
              return (
                <button
                  key={v.id}
                  type="button"
                  disabled={busy}
                  onClick={() => onSelectVersion(v.version_number)}
                  className={`min-h-[40px] sm:min-h-[36px] px-3.5 sm:px-3 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  نسخه {formatNumber(v.version_number, locale)}
                </button>
              );
            })}
          </div>

          {canUndo && (
            <button
              type="button"
              disabled={busy}
              onClick={onUndoVersion}
              className="w-full sm:w-auto min-h-[42px] sm:min-h-[36px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 hover:border-[var(--accent)] whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>بازگردانی به نسخه قبل (Undo)</span>
            </button>
          )}
        </div>

        {activeVersion.change_summary && (
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 px-3.5 sm:px-4 py-3 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2 leading-relaxed">
            <Sparkles className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">خلاصه نسخه {formatNumber(activeVersion.version_number, locale)}: </span>
              <span>{activeVersion.change_summary}</span>
            </div>
          </div>
        )}
      </div>

      {/* Safety Warnings Banner */}
      {(program.safety_warnings?.length > 0 || activeVersion.safety_notes) && (
        <div className="rounded-2xl sm:rounded-3xl border border-amber-500/40 bg-amber-500/10 p-4 sm:p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-black text-amber-800 dark:text-amber-300">
            <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0" />
            <span>هشدارهای ایمنی و سلامتی</span>
          </div>
          {activeVersion.safety_notes && (
            <p className="text-xs font-bold text-amber-900 dark:text-amber-200 leading-relaxed">
              {activeVersion.safety_notes}
            </p>
          )}
          <ul className="space-y-1 text-xs text-amber-800 dark:text-amber-200/90 leading-relaxed list-disc pr-5">
            {program.safety_warnings.map((w, idx) => (
              <li key={idx}>{w}</li>
            ))}
          </ul>
          {program.medical_disclaimer && (
            <p className="text-[11px] text-amber-700 dark:text-amber-300/80 pt-1">
              {program.medical_disclaimer}
            </p>
          )}
        </div>
      )}

      {/* Suitability + Muscle Coverage Split */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 sm:gap-4 items-stretch">
        <div className="md:col-span-6 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] p-4 sm:p-5 flex flex-col justify-between space-y-3">
          <div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              این برنامه برای چه کسی مناسب است؟
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
              {program.suitable_for}
            </p>
          </div>
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80">
            <h4 className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
              منطق علمی انتخاب این تقسیم‌بندی
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
              {program.split_rationale}
            </p>
          </div>
        </div>

        <div className="md:col-span-6 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              پوشش هفتگی گروه‌های عضلانی
            </h3>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              ست کاری هفتگی
            </span>
          </div>
          <div className="space-y-2.5">
            {program.muscle_coverage?.map((item) => {
              const widthPct = Math.max(8, Math.round((item.weekly_sets / maxCoverageSets) * 100));
              return (
                <div key={item.muscle} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {item.muscle}
                    </span>
                    <span className="font-mono-num text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatNumber(item.weekly_sets, locale)} ست ({formatNumber(item.percentage, locale)}٪)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${widthPct}%` }}
                      transition={{ duration: 0.4 }}
                      className="h-full rounded-full bg-[var(--accent)]"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Days Horizontal Switcher & Exercises */}
      <div className="space-y-3.5 sm:space-y-4">
        <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1.5 -mx-4 px-4 sm:mx-0 sm:px-0 snap-x snap-mandatory">
          {program.days.map((day, idx) => {
            const active = idx === safeDayIdx;
            return (
              <button
                key={day.day_order + '-' + idx}
                type="button"
                onClick={() => setSelectedDayIdx(idx)}
                className={`snap-start min-w-[158px] sm:min-w-[180px] p-3.5 rounded-2xl border text-right transition-all shrink-0 ${
                  active
                    ? 'border-[var(--accent)] bg-white dark:bg-[#141923] shadow-sm'
                    : 'border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-[#11151C]/70 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {day.day_label || `روز ${formatNumber(day.day_order, locale)}`} ·{' '}
                  {formatNumber(day.exercises.length, locale)} حرکت
                </div>
                <div className="text-xs font-extrabold text-slate-900 dark:text-white mt-1 line-clamp-1">
                  {day.name}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                  {day.focus_muscles}
                </div>
              </button>
            );
          })}
        </div>

        {currentDay && (
          <div className="rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] overflow-hidden">
            {/* Day Header */}
            <div className="p-4 sm:p-6 border-b border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {currentDay.day_label} · {currentDay.focus_muscles}
                </div>
                <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-1">
                  {currentDay.name}
                </h3>
              </div>

              <div className="grid grid-cols-3 sm:flex items-center sm:gap-4 rounded-xl sm:rounded-none bg-slate-50 dark:bg-[#0C1017] sm:bg-transparent sm:dark:bg-transparent divide-x divide-x-reverse divide-slate-200/80 dark:divide-slate-800 sm:divide-none py-2.5 sm:py-0 text-center sm:text-right text-xs text-slate-600 dark:text-slate-300 tabular-nums shrink-0">
                <div className="px-2 sm:px-0">
                  <span className="font-black text-slate-900 dark:text-white">
                    {formatNumber(currentDay.exercises.length, locale)}
                  </span>{' '}
                  حرکت
                </div>
                <span className="hidden sm:inline text-slate-300 dark:text-slate-700" aria-hidden="true">|</span>
                <div className="px-2 sm:px-0">
                  <span className="font-black text-slate-900 dark:text-white">
                    {formatNumber(
                      currentDay.exercises.reduce((sum, item) => sum + item.sets, 0),
                      locale
                    )}
                  </span>{' '}
                  ست کل
                </div>
                <span className="hidden sm:inline text-slate-300 dark:text-slate-700" aria-hidden="true">|</span>
                <div className="px-2 sm:px-0 inline-flex items-center justify-center sm:justify-start gap-1">
                  <Clock className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span className="font-black text-slate-900 dark:text-white">
                    {formatNumber(currentDay.estimated_duration_min, locale)}
                  </span>{' '}
                  دقیقه
                </div>
              </div>
            </div>

            {/* Warmup Strip */}
            {currentDay.warmup_notes && (
              <div className="px-4 sm:px-6 py-3 sm:py-3.5 bg-slate-50/80 dark:bg-slate-900/50 border-b border-slate-100 dark:border-slate-800/80 flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                <Flame className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-extrabold text-slate-900 dark:text-white">پیش‌گرم کردن قبل از تمرین: </span>
                  {currentDay.warmup_notes}
                </div>
              </div>
            )}

            {/* Exercises List */}
            <div className="divide-y divide-slate-200/75 dark:divide-slate-800/80">
              {currentDay.exercises.map((ex, eIdx) => {
                const exKey = `${safeDayIdx}-${eIdx}-${ex.name_en}`;
                const expanded = expandedExKey === exKey;
                const isCompound = ex.movement_type === 'compound';
                const hasAlternatives = Boolean(ex.alternatives && ex.alternatives.length > 0);
                const movementLabel =
                  ex.movement_type === 'compound'
                    ? 'چندمفصلی اصلی'
                    : ex.movement_type === 'isolation'
                    ? 'تک‌مفصلی'
                    : ex.movement_type === 'core'
                    ? 'میان‌تنه'
                    : 'هوازی';

                return (
                  <div
                    key={exKey}
                    className="px-4 py-4 sm:px-6 sm:py-6 space-y-3.5 sm:space-y-4 transition-colors hover:bg-slate-50/50 dark:hover:bg-white/[0.015]"
                  >
                    {/* Row Header: Order + Title + Metadata + Desktop Actions */}
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                      <div className="flex items-start gap-3 sm:gap-3.5 min-w-0">
                        <div
                          className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl flex items-center justify-center text-xs sm:text-sm font-mono-num font-black shrink-0 tabular-nums ${
                            isCompound
                              ? 'bg-[var(--accent)] text-[var(--accent-fg)] shadow-sm'
                              : 'bg-slate-100 dark:bg-slate-800/90 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {formatNumber(ex.order || eIdx + 1, locale)}
                        </div>

                        <div className="min-w-0">
                          <h4 className="text-[15px] sm:text-[17px] font-black text-slate-900 dark:text-white leading-snug">
                            {ex.name_fa}
                          </h4>
                          <div className="flex flex-wrap items-center gap-x-1.5 sm:gap-x-2 gap-y-0.5 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1">
                            <span className="font-bold text-slate-700 dark:text-slate-200">
                              {ex.primary_muscle}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{ex.equipment}</span>
                            <span aria-hidden="true">·</span>
                            <span>{movementLabel}</span>
                            {ex.name_en && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                                  {ex.name_en}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="hidden sm:flex items-center gap-2 shrink-0 self-start">
                        {hasAlternatives && (
                          <button
                            type="button"
                            onClick={() => setAltModalExercise(ex)}
                            className="min-h-[38px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 hover:border-[var(--accent)] hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
                          >
                            <Repeat className="w-3.5 h-3.5 text-[var(--accent)]" />
                            <span>جایگزین ({formatNumber(ex.alternatives.length, locale)})</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setExpandedExKey(expanded ? null : exKey)}
                          className={`min-h-[38px] px-3.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                            expanded
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-slate-900 dark:text-white'
                              : 'border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:border-[var(--accent)] hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {expanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                          <span>فرم و نکات</span>
                        </button>
                      </div>
                    </div>

                    {/* Unified 2x2 Mobile / 4-Column Desktop Hairline Prescription Grid */}
                    <div className="rounded-2xl overflow-hidden bg-slate-200/75 dark:bg-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-px">
                      <div className="bg-slate-50 dark:bg-[#0C1017] px-3.5 py-3 sm:px-4 sm:py-3.5">
                        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          تعداد ست
                        </div>
                        <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
                          <span className="text-lg sm:text-xl font-black font-mono-num text-slate-900 dark:text-white">
                            {formatNumber(ex.sets, locale)}
                          </span>
                          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                            ست
                          </span>
                        </div>
                      </div>

                      <div className="bg-slate-50 dark:bg-[#0C1017] px-3.5 py-3 sm:px-4 sm:py-3.5">
                        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          بازه تکرار
                        </div>
                        <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
                          <span className="text-lg sm:text-xl font-black font-mono-num text-slate-900 dark:text-white">
                            {ex.rep_range}
                          </span>
                          {!ex.rep_range.includes('تکرار') && !ex.rep_range.includes('ثانیه') && (
                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                              تکرار
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="bg-slate-50 dark:bg-[#0C1017] px-3.5 py-3 sm:px-4 sm:py-3.5">
                        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          فشار / شدت
                        </div>
                        <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
                          <span className="text-base sm:text-lg font-black font-mono-num text-[var(--accent)]">
                            {ex.intensity_type.toUpperCase()} {ex.intensity_value}
                          </span>
                        </div>
                      </div>

                      <div className="bg-slate-50 dark:bg-[#0C1017] px-3.5 py-3 sm:px-4 sm:py-3.5">
                        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          زمان استراحت
                        </div>
                        <div className="mt-1 flex items-baseline gap-1.5 tabular-nums">
                          <span className="text-lg sm:text-xl font-black font-mono-num text-slate-900 dark:text-white">
                            {formatNumber(ex.rest_sec, locale)}
                          </span>
                          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                            ثانیه
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Initial Weight Guidance */}
                    <div className="flex items-start gap-2 text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
                      <Dumbbell className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                      <p>
                        <span className="font-extrabold text-slate-900 dark:text-white">وزنه شروع: </span>
                        {ex.initial_weight_guidance}
                      </p>
                    </div>

                    {/* Mobile Balanced Thumb-Friendly Action Row */}
                    <div className={`grid gap-2 sm:hidden ${hasAlternatives ? 'grid-cols-2' : 'grid-cols-1'}`}>
                      {hasAlternatives && (
                        <button
                          type="button"
                          onClick={() => setAltModalExercise(ex)}
                          className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all whitespace-nowrap"
                        >
                          <Repeat className="w-3.5 h-3.5 text-[var(--accent)]" />
                          <span>جایگزین ({formatNumber(ex.alternatives.length, locale)})</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setExpandedExKey(expanded ? null : exKey)}
                        className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all whitespace-nowrap ${
                          expanded
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-slate-900 dark:text-white'
                            : 'border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {expanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                        <span>فرم و نکات</span>
                      </button>
                    </div>

                    {/* Expanded Form Tips */}
                    {expanded && (
                      <div className="rounded-2xl bg-slate-50 dark:bg-[#0C1017] p-3.5 sm:p-4 text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 space-y-2 leading-relaxed">
                        <p>
                          <span className="font-extrabold text-slate-900 dark:text-white">تکنیک صحیح اجرا: </span>
                          {ex.form_tips}
                        </p>
                        {ex.notes && (
                          <p className="pt-2 border-t border-slate-200/70 dark:border-slate-800/80">
                            <span className="font-extrabold text-slate-900 dark:text-white">یادداشت مربی: </span>
                            {ex.notes}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {currentDay.day_notes && (
              <div className="px-4 sm:px-6 py-3.5 bg-slate-50/60 dark:bg-slate-900/40 border-t border-slate-100 dark:border-slate-800/80 flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <Info className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                <span>
                  <span className="font-bold text-slate-900 dark:text-white">نکته جلسه: </span>
                  {currentDay.day_notes}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Scientific Guides: FITT-VP, 4-12 Week Progression, Recovery & Nutrition */}
      <div className="rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] p-4 sm:p-6 space-y-4">
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-900 overflow-x-auto snap-x">
          {[
            { id: 'fitt', label: 'اصول علمی FITT-VP' },
            { id: 'progression', label: 'نقشه پیشرفت ۴ تا ۱۲ هفته' },
            { id: 'recovery', label: 'خواب، تغذیه و ریکاوری' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setGuideTab(tab.id as typeof guideTab)}
              className={`snap-start flex-1 min-h-[44px] sm:min-h-[40px] px-3.5 rounded-xl text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 ${
                guideTab === tab.id
                  ? 'bg-white dark:bg-[#171C26] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {guideTab === 'fitt' && program.fitt_vp && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs leading-relaxed">
            {[
              { title: 'تواتر هفتگی (Frequency)', val: program.fitt_vp.frequency },
              { title: 'شدت تمرین (Intensity)', val: program.fitt_vp.intensity },
              { title: 'زمان جلسات (Time)', val: program.fitt_vp.time },
              { title: 'نوع تمرین (Type)', val: program.fitt_vp.type },
              { title: 'حجم تمرینی (Volume)', val: program.fitt_vp.volume },
              { title: 'اضافه‌بار تدریجی (Progression)', val: program.fitt_vp.progression },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3.5"
              >
                <div className="font-extrabold text-slate-900 dark:text-white">{item.title}</div>
                <p className="mt-1 text-slate-600 dark:text-slate-300">{item.val}</p>
              </div>
            ))}
          </div>
        )}

        {guideTab === 'progression' && (
          <div className="space-y-3">
            {program.progression_plan?.map((phase, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4 space-y-1.5 text-xs leading-relaxed"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-black text-slate-900 dark:text-white">{phase.title}</span>
                  <span className="font-mono-num font-bold text-[var(--accent)]">{phase.weeks}</span>
                </div>
                <p className="text-slate-600 dark:text-slate-300">{phase.focus}</p>
                <p className="text-slate-700 dark:text-slate-200">
                  <span className="font-bold">قانون افزایش وزنه: </span>
                  {phase.load_rule}
                </p>
                <p className="text-slate-500 dark:text-slate-400">
                  <span className="font-bold">دی‌لود / ریکاوری: </span>
                  {phase.deload_note}
                </p>
              </div>
            ))}
          </div>
        )}

        {guideTab === 'recovery' && program.recovery_guide && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs leading-relaxed">
            {[
              { title: 'پیش‌گرم کردن استاندارد', val: program.recovery_guide.warmup },
              { title: 'خواب و بازیابی سیستم عصبی', val: program.recovery_guide.sleep },
              { title: 'تغذیه کلی و آبرسانی', val: program.recovery_guide.hydration_and_nutrition },
              { title: 'روزهای استراحت فعال', val: program.recovery_guide.recovery_days },
              { title: 'نکته مکمل‌ها و سبک زندگی', val: program.recovery_guide.supplements_note },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3.5"
              >
                <div className="font-extrabold text-slate-900 dark:text-white">{item.title}</div>
                <p className="mt-1 text-slate-600 dark:text-slate-300">{item.val}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Exercise Alternatives Modal */}
      {altModalExercise && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setAltModalExercise(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#131720] border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400">جایگزین‌های پیشنهادی</span>
                <h4 className="text-base font-black text-slate-900 dark:text-white mt-0.5">
                  {altModalExercise.name_fa}
                </h4>
              </div>
              <button
                type="button"
                aria-label="بستن"
                onClick={() => setAltModalExercise(null)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {altModalExercise.alternatives.map((alt: AiExerciseAlternative, idx: number) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-3.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Dumbbell className="w-4 h-4 text-[var(--accent)]" />
                      {alt.name_fa}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">{alt.equipment}</span>
                  </div>
                  {alt.name_en && (
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      {alt.name_en}
                    </div>
                  )}
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                    {alt.reason}
                  </p>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setAltModalExercise(null)}
              className="w-full min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold"
            >
              بستن
            </button>
          </div>
        </div>
      )}

      {/* Mobile Sticky Bottom Action Bar (replaces bottom nav cleanly while in preview so sticky chrome stays <= 15%) */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 min-h-[68px] py-2 px-3 bg-white/95 dark:bg-[#0E1117]/95 backdrop-blur-lg border-t border-slate-200 dark:border-slate-800 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] dark:shadow-[0_-8px_24px_rgba(0,0,0,0.45)] flex items-center gap-2 pb-safe">
        <button
          type="button"
          onClick={onOpenApprovalModal}
          disabled={busy}
          className="flex-1 min-h-[48px] px-3 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] transition-transform whitespace-nowrap"
        >
          <Check className="w-4 h-4" />
          <span>تأیید و ذخیره برنامه</span>
        </button>
        <button
          type="button"
          onClick={onOpenChatMobile}
          disabled={busy}
          className="min-h-[48px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-extrabold flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform whitespace-nowrap"
        >
          <MessageSquare className="w-4 h-4 text-[var(--accent)]" />
          <span>درخواست تغییر</span>
        </button>
        <button
          type="button"
          onClick={onCancelDraft}
          disabled={busy}
          aria-label="خروج از پیش‌نمایش"
          className="min-h-[48px] min-w-[46px] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center active:scale-[0.98] transition-transform"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
