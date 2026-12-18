'use client';

import React, { useMemo, useState } from 'react';
import { motion, Reorder } from 'motion/react';
import {
  Plus,
  Copy,
  Trash2,
  Check,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Play,
  Edit3,
  Layers,
  X,
  Search,
  Sparkles,
  NotebookText,
} from 'lucide-react';
import type {
  BootstrapPayload,
  Exercise,
  IntensityType,
  ProgramExercise,
  ProgramGoalType,
  ProgramSystemType,
  TrainingDay,
  TrainingProgram,
} from '@/types/ironlog';
import { useToast } from '@/components/shared/ToastProvider';
import { formatNumber } from '@/lib/jalali';

interface ProgramsViewProps {
  data: BootstrapPayload;
  onRefreshData: (nextData: BootstrapPayload) => void;
  onStartDayWorkout: (day: TrainingDay) => void;
  onOpenAiCoach?: () => void;
  onOpenNotes?: (day: TrainingDay) => void;
}

const GOAL_LABELS: Record<ProgramGoalType, string> = {
  hypertrophy: 'حجم',
  strength: 'قدرت',
  cut: 'کات',
  beginner: 'مبتدی',
  advanced: 'پیشرفته',
  custom: 'سفارشی',
};

const SYSTEM_LABELS: Record<ProgramSystemType, string> = {
  ppl: 'Push / Pull / Legs',
  upper_lower: 'Upper / Lower',
  full_body: 'Full Body',
  arnold: 'Arnold Split',
  bro_split: 'Bro Split',
  custom: 'سیستم دلخواه',
};

interface EditableExerciseItem {
  uid: string;
  exercise_id: number;
  exercise?: Exercise;
  target_sets: number;
  target_reps: string;
  intensity_type: IntensityType;
  intensity_value: string;
  rest_sec: number;
  notes: string;
}

const STARTER_TEMPLATES: {
  id: string;
  label: string;
  name: string;
  goal: ProgramGoalType;
  days: { name: string; muscle_groups: string }[];
}[] = [
  {
    id: 'ppl3',
    label: 'PPL ۳ روزه',
    name: 'برنامه Push / Pull / Legs (۳ روزه)',
    goal: 'hypertrophy',
    days: [
      { name: 'روز اول — پوش (Push)', muscle_groups: 'سینه، سرشانه، پشت بازو' },
      { name: 'روز دوم — پول (Pull)', muscle_groups: 'پشت و زیربغل، جلو بازو' },
      { name: 'روز سوم — پا (Legs)', muscle_groups: 'چهارسر، همسترینگ، ساق' },
    ],
  },
  {
    id: 'ul4',
    label: 'بالاتنه / پایین‌تنه ۴ روزه',
    name: 'برنامه بالاتنه / پایین‌تنه (۴ روزه)',
    goal: 'strength',
    days: [
      { name: 'روز اول — بالاتنه قدرتی', muscle_groups: 'سینه، پشت، سرشانه، بازو' },
      { name: 'روز دوم — پایین‌تنه قدرتی', muscle_groups: 'چهارسر، همسترینگ، ساق' },
      { name: 'روز سوم — بالاتنه حجمی', muscle_groups: 'سینه، زیربغل، سرشانه، بازو' },
      { name: 'روز چهارم — پایین‌تنه حجمی', muscle_groups: 'پا، باسن، شکم' },
    ],
  },
  {
    id: 'fb3',
    label: 'فول‌بادی ۳ روزه',
    name: 'برنامه فول‌بادی (۳ روزه)',
    goal: 'beginner',
    days: [
      { name: 'روز اول — فول‌بادی A', muscle_groups: 'سینه، پشت، چهارسر' },
      { name: 'روز دوم — فول‌بادی B', muscle_groups: 'سرشانه، زیربغل، همسترینگ' },
      { name: 'روز سوم — فول‌بادی C', muscle_groups: 'سینه، پا، بازو و شکم' },
    ],
  },
];

export function ProgramsView({
  data,
  onRefreshData,
  onStartDayWorkout,
  onOpenAiCoach,
  onOpenNotes,
}: ProgramsViewProps) {
  const { showToast, confirmAction } = useToast();
  const { profile, programs, exercises } = data;

  const [selectedProgId, setSelectedProgId] = useState<number>(
    () => programs.find((p) => p.is_active)?.id ?? programs[0]?.id ?? 0
  );
  const selectedProgram: TrainingProgram | undefined =
    programs.find((p) => p.id === selectedProgId) ?? programs.find((p) => p.is_active) ?? programs[0];

  // Manual create program modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newProgName, setNewProgName] = useState('');
  const [newGoal, setNewGoal] = useState<ProgramGoalType>('hypertrophy');
  const [newDaysCount, setNewDaysCount] = useState(3);
  const [customDays, setCustomDays] = useState<{ name: string; muscle_groups: string }[]>(() =>
    Array.from({ length: 7 }, (_, i) => ({
      name: `روز تمرین ${i + 1}`,
      muscle_groups: '',
    }))
  );
  const [newDesc, setNewDesc] = useState('');
  const [busy, setBusy] = useState(false);

  // Day editor modal state
  const [editingDay, setEditingDay] = useState<TrainingDay | null>(null);
  const [dayName, setDayName] = useState('');
  const [dayMuscles, setDayMuscles] = useState('');
  const [dayNotes, setDayNotes] = useState('');
  const [dayExercises, setDayExercises] = useState<EditableExerciseItem[]>([]);
  const [exSearch, setExSearch] = useState('');
  const [exMuscleFilter, setExMuscleFilter] = useState<string>('همه');
  const [showAddExPicker, setShowAddExPicker] = useState(false);

  const muscleFilterOptions = useMemo(() => {
    const muscles = Array.from(new Set(exercises.map((e) => e.primary_muscle)));
    return ['همه', ...muscles];
  }, [exercises]);

  const filteredPickerExercises = useMemo(() => {
    const q = exSearch.trim().toLowerCase();
    return exercises.filter((e) => {
      const matchMuscle = exMuscleFilter === 'همه' || e.primary_muscle === exMuscleFilter;
      if (!matchMuscle) return false;
      if (!q) return true;
      return (
        e.name_fa.toLowerCase().includes(q) ||
        e.name_en.toLowerCase().includes(q) ||
        e.primary_muscle.toLowerCase().includes(q)
      );
    });
  }, [exercises, exSearch, exMuscleFilter]);

  const openDayEditor = (day: TrainingDay) => {
    setEditingDay(day);
    setDayName(day.name);
    setDayMuscles(day.muscle_groups);
    setDayNotes(day.notes);
    setDayExercises(
      day.exercises.map((pe: ProgramExercise, idx: number) => ({
        uid: `${pe.id}-${idx}-${Date.now()}`,
        exercise_id: pe.exercise_id,
        exercise: pe.exercise ?? exercises.find((e) => e.id === pe.exercise_id),
        target_sets: pe.target_sets,
        target_reps: pe.target_reps,
        intensity_type: pe.intensity_type,
        intensity_value: pe.intensity_value,
        rest_sec: pe.rest_sec,
        notes: pe.notes || '',
      }))
    );
    setShowAddExPicker(false);
    setExSearch('');
    setExMuscleFilter('همه');
  };

  const handleCreateProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const daysPayload = customDays.slice(0, newDaysCount).map((d, idx) => ({
        name: d.name.trim() || `روز تمرین ${idx + 1}`,
        muscle_groups: d.muscle_groups.trim() || 'سفارشی',
      }));
      const res = await fetch('/api/programs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name:
            newProgName.trim() ||
            `برنامه دستی (${formatNumber(newDaysCount, profile.number_locale)} روزه)`,
          system_type: 'custom',
          goal_type: newGoal,
          days_per_week: newDaysCount,
          days: daysPayload,
          description: newDesc.trim(),
          is_active: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onRefreshData(json);
      const newest = json.programs.find((p: TrainingProgram) => p.is_active) ?? json.programs[0];
      if (newest) setSelectedProgId(newest.id);
      setShowCreateModal(false);
      setNewProgName('');
      setNewDesc('');
      setCustomDays(
        Array.from({ length: 7 }, (_, i) => ({
          name: `روز تمرین ${i + 1}`,
          muscle_groups: '',
        }))
      );
      showToast('برنامه دستی جدید ساخته و فعال شد! حالا حرکات هر روز را بچینید.', 'success');
      if (newest?.days?.[0]) {
        openDayEditor(newest.days[0]);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ساخت برنامه', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleActivateProgram = async (progId: number) => {
    try {
      const res = await fetch(`/api/programs/${progId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: true }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onRefreshData(json);
      setSelectedProgId(progId);
      showToast('برنامه انتخاب‌شده فعال شد.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا', 'error');
    }
  };

  const handleCloneProgram = async (prog: TrainingProgram) => {
    try {
      const res = await fetch('/api/programs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cloneFromProgramId: prog.id,
          name: `${prog.name} — نسخه ${prog.version + 1}`,
          activate: false,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onRefreshData(json);
      showToast('نسخه جدید از برنامه ذخیره شد.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در کپی برنامه', 'error');
    }
  };

  const handleDeleteProgram = async (prog: TrainingProgram) => {
    const ok = await confirmAction({
      title: 'حذف برنامه تمرینی',
      message: `آیا از حذف برنامه «${prog.name}» مطمئن هستید؟`,
      confirmLabel: 'حذف برنامه',
      destructive: true,
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/programs/${prog.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onRefreshData(json);
      setSelectedProgId(json.programs[0]?.id ?? 0);
      showToast('برنامه حذف شد.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در حذف برنامه', 'error');
    }
  };

  const handleCopyDay = async (progId: number, dayId: number) => {
    try {
      const res = await fetch(`/api/programs/${progId}/days`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ copyFromDayId: dayId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onRefreshData(json);
      showToast('یک کپی از روز تمرین ساخته شد.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا', 'error');
    }
  };

  const handleAddEmptyDay = async (progId: number) => {
    try {
      const res = await fetch(`/api/programs/${progId}/days`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'روز تمرین جدید' }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onRefreshData(json);
      showToast('روز جدید اضافه شد.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا', 'error');
    }
  };

  const handleDeleteDay = async (day: TrainingDay) => {
    const ok = await confirmAction({
      title: 'حذف روز تمرین',
      message: `روز «${day.name}» حذف شود؟`,
      confirmLabel: 'حذف روز',
      destructive: true,
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/days/${day.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onRefreshData(json);
      showToast('روز تمرین حذف شد.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا', 'error');
    }
  };

  const moveExercise = (index: number, dir: -1 | 1) => {
    const nextIdx = index + dir;
    if (nextIdx < 0 || nextIdx >= dayExercises.length) return;
    const copy = [...dayExercises];
    const [item] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, item);
    setDayExercises(copy);
  };

  const handleSaveDay = async () => {
    if (!editingDay) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/days/${editingDay.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: dayName.trim() || editingDay.name,
          muscle_groups: dayMuscles.trim(),
          notes: dayNotes.trim(),
          exercises: dayExercises.map((ex) => ({
            exercise_id: ex.exercise_id,
            target_sets: ex.target_sets,
            target_reps: ex.target_reps,
            intensity_type: ex.intensity_type,
            intensity_value: ex.intensity_value,
            rest_sec: ex.rest_sec,
            notes: ex.notes,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onRefreshData(json);
      setEditingDay(null);
      showToast('تغییرات روز تمرین ذخیره شد.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ذخیره روز', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">برنامه‌های تمرینی</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            ساخت دستی برنامه و چیدمان دلخواه روزها و حرکات، یا طراحی اختصاصی با مربی هوشمند AI.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onOpenAiCoach && (
            <button
              type="button"
              onClick={onOpenAiCoach}
              className="min-h-[44px] px-4 py-2.5 rounded-2xl border border-[var(--accent)]/50 bg-[var(--accent-soft)] text-slate-900 dark:text-white font-extrabold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-[var(--accent)]" />
              <span>ساخت برنامه با مربی AI</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>ساخت دستی برنامه</span>
          </button>
        </div>
      </div>

      {/* Program Switcher Tabs */}
      <div className="flex items-stretch gap-3 overflow-x-auto pb-2">
        {programs.map((prog) => {
          const isSelected = prog.id === selectedProgram?.id;
          return (
            <button
              key={prog.id}
              type="button"
              onClick={() => setSelectedProgId(prog.id)}
              className={`min-w-[210px] text-right p-4 rounded-2xl border transition-all shrink-0 ${
                isSelected
                  ? 'border-[var(--accent)] bg-white dark:bg-[#141923] shadow-sm'
                  : 'border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-[#11151C]/70 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  {GOAL_LABELS[prog.goal_type]} · {formatNumber(prog.days_per_week, profile.number_locale)} روز
                </span>
                {prog.is_active && (
                  <span className="font-bold text-[var(--accent)]">فعال</span>
                )}
              </div>
              <div className="mt-1.5 text-sm font-extrabold text-slate-900 dark:text-white line-clamp-1">
                {prog.name}
              </div>
              <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                {SYSTEM_LABELS[prog.system_type]} · نسخه {formatNumber(prog.version, profile.number_locale)}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Program Details & Days */}
      {selectedProgram && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>{SYSTEM_LABELS[selectedProgram.system_type]}</span>
                <span>·</span>
                <span>{GOAL_LABELS[selectedProgram.goal_type]}</span>
                <span>·</span>
                <span>{formatNumber(selectedProgram.days.length, profile.number_locale)} روز در هفته</span>
              </div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white mt-1">
                {selectedProgram.name}
              </h2>
              {selectedProgram.description && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {selectedProgram.description}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!selectedProgram.is_active && (
                <button
                  type="button"
                  onClick={() => handleActivateProgram(selectedProgram.id)}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Check className="w-4 h-4" />
                  <span>فعال‌سازی</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => handleAddEmptyDay(selectedProgram.id)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5 hover:border-[var(--accent)] whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>افزودن روز</span>
              </button>
              <button
                type="button"
                onClick={() => handleCloneProgram(selectedProgram)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5 hover:border-[var(--accent)] whitespace-nowrap"
              >
                <Layers className="w-4 h-4" />
                <span>ذخیره نسخه جدید</span>
              </button>
              <button
                type="button"
                onClick={() => handleDeleteProgram(selectedProgram)}
                aria-label="حذف برنامه"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-rose-500 hover:bg-rose-500/10"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Training Day Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {selectedProgram.days.map((day, idx) => (
              <motion.div
                key={day.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: idx * 0.04 }}
                className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        روز {formatNumber(day.day_order, profile.number_locale)} · {day.muscle_groups}
                      </span>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
                        {day.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openDayEditor(day)}
                        aria-label="ویرایش روز"
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:text-[var(--accent)] hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyDay(selectedProgram.id, day.id)}
                        aria-label="کپی روز"
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:text-[var(--accent)] hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDay(day)}
                        aria-label="حذف روز"
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:text-rose-500 hover:bg-rose-500/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {day.notes && (
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {day.notes}
                    </p>
                  )}

                  <div className="mt-4 space-y-2">
                    {day.exercises.length === 0 ? (
                      <div className="py-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                        هنوز حرکتی اضافه نشده — دکمه ویرایش را بزنید.
                      </div>
                    ) : (
                      day.exercises.map((pe, eIdx) => (
                        <div
                          key={pe.id}
                          className="flex items-center justify-between gap-2 text-xs py-2 border-b border-slate-100 dark:border-slate-800/70 last:border-b-0"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-slate-800 dark:text-slate-200 truncate">
                              {formatNumber(eIdx + 1, profile.number_locale)}. {pe.exercise?.name_fa}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {pe.intensity_type.toUpperCase()} {pe.intensity_value} · استراحت{' '}
                              {formatNumber(pe.rest_sec, profile.number_locale)} ثانیه
                            </div>
                            {pe.notes && (
                              <div className="text-[11px] text-[var(--accent)]/90 mt-0.5 line-clamp-1">
                                نکته: {pe.notes}
                              </div>
                            )}
                          </div>
                          <div className="font-mono-num font-bold text-slate-700 dark:text-slate-200 shrink-0">
                            {formatNumber(pe.target_sets, profile.number_locale)} × {pe.target_reps}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onStartDayWorkout(day)}
                    className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>ثبت این تمرین</span>
                  </button>
                  {onOpenNotes && (
                    <button
                      type="button"
                      onClick={() => onOpenNotes(day)}
                      title="ساخت نوت برای بردن به باشگاه"
                      className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold hover:border-[var(--accent)] hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <NotebookText className="w-3.5 h-3.5 text-[var(--accent)]" />
                      <span>نوت باشگاه</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openDayEditor(day)}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    ویرایش حرکات
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Manual Create Program Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-3xl bg-white dark:bg-[#131720] border border-slate-200 dark:border-slate-800 shadow-2xl my-8 overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                ساخت دستی برنامه جدید
              </h3>
              <button
                type="button"
                aria-label="بستن"
                onClick={() => setShowCreateModal(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateProgram} className="flex-1 overflow-y-auto p-6 space-y-4">
              <div>
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-2">
                  الگوی آماده سریع (اختیاری)
                </span>
                <div className="flex flex-wrap gap-2">
                  {STARTER_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        setNewProgName(tpl.name);
                        setNewGoal(tpl.goal);
                        setNewDaysCount(tpl.days.length);
                        setCustomDays(
                          Array.from({ length: 7 }, (_, i) =>
                            tpl.days[i]
                              ? { ...tpl.days[i] }
                              : { name: `روز تمرین ${i + 1}`, muscle_groups: '' }
                          )
                        );
                      }}
                      className="min-h-[36px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">نام برنامه</span>
                <input
                  type="text"
                  value={newProgName}
                  onChange={(e) => setNewProgName(e.target.value)}
                  placeholder="مثلاً برنامه اختصاصی پاییز"
                  className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3.5 text-sm"
                />
              </label>

              <div>
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-2">
                  تعداد روز تمرین در هفته
                </span>
                <div className="grid grid-cols-7 gap-1.5">
                  {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setNewDaysCount(d)}
                      className={`min-h-[42px] rounded-xl text-xs font-bold border ${
                        newDaysCount === d
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                      }`}
                    >
                      {formatNumber(d, profile.number_locale)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 block">
                  عنوان روزهای تمرین (سفارشی)
                </span>
                <div className="space-y-2 max-h-48 overflow-y-auto pl-1">
                  {Array.from({ length: newDaysCount }).map((_, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2">
                      <input
                        type="text"
                        value={customDays[idx]?.name ?? ''}
                        onChange={(e) =>
                          setCustomDays((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, name: e.target.value } : item
                            )
                          )
                        }
                        placeholder={`روز ${formatNumber(idx + 1, profile.number_locale)}`}
                        className="col-span-7 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-xs font-bold"
                      />
                      <input
                        type="text"
                        value={customDays[idx]?.muscle_groups ?? ''}
                        onChange={(e) =>
                          setCustomDays((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, muscle_groups: e.target.value } : item
                            )
                          )
                        }
                        placeholder="عضلات هدف (مثلاً سینه)"
                        className="col-span-5 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 block mb-2">
                  نوع برنامه / هدف
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(Object.keys(GOAL_LABELS) as ProgramGoalType[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setNewGoal(g)}
                      className={`min-h-[40px] rounded-xl text-xs font-bold border ${
                        newGoal === g
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900'
                      }`}
                    >
                      {GOAL_LABELS[g]}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">توضیحات (اختیاری)</span>
                <input
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="یادداشت درباره تمرکز برنامه..."
                  className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3.5 text-sm"
                />
              </label>

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[48px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-sm"
              >
                {busy ? 'در حال ساخت...' : 'ساخت برنامه و شروع چیدمان'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Day & Exercises Drag-and-Drop Editor Modal */}
      {editingDay && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
          onClick={() => setEditingDay(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-3xl bg-white dark:bg-[#131720] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                ویرایش روز تمرین
              </h3>
              <button
                type="button"
                aria-label="بستن"
                onClick={() => setEditingDay(null)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-semibold text-slate-500">نام روز تمرین</span>
                  <input
                    type="text"
                    value={dayName}
                    onChange={(e) => setDayName(e.target.value)}
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm font-bold"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-slate-500">گروه عضلانی</span>
                  <input
                    type="text"
                    value={dayMuscles}
                    onChange={(e) => setDayMuscles(e.target.value)}
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-semibold text-slate-500">یادداشت روز</span>
                <input
                  type="text"
                  value={dayNotes}
                  onChange={(e) => setDayNotes(e.target.value)}
                  placeholder="مثلاً گرم کردن کتف قبل از پرس سینه..."
                  className="mt-1 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm"
                />
              </label>

              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                  حرکات ({formatNumber(dayExercises.length, profile.number_locale)}) — با کشیدن یا فلش‌ها جابه‌جا کنید
                </span>
                <button
                  type="button"
                  onClick={() => setShowAddExPicker((v) => !v)}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-bold flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>افزودن حرکت</span>
                </button>
              </div>

              {showAddExPicker && (
                <div className="p-4 rounded-2xl border border-[var(--accent)]/50 bg-slate-50 dark:bg-slate-900/90 space-y-3">
                  <div className="relative">
                    <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={exSearch}
                      onChange={(e) => setExSearch(e.target.value)}
                      placeholder="جستجوی نام فارسی یا انگلیسی حرکت (مثلاً پرس سینه یا Squat)..."
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 pr-9 pl-3 text-sm"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {muscleFilterOptions.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setExMuscleFilter(m)}
                        className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 border transition-colors ${
                          exMuscleFilter === m
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                  <div className="max-h-56 overflow-y-auto divide-y divide-slate-200/70 dark:divide-slate-800">
                    {filteredPickerExercises.map((ex) => (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => {
                          setDayExercises((prev) => [
                            ...prev,
                            {
                              uid: `new-${ex.id}-${Date.now()}`,
                              exercise_id: ex.id,
                              exercise: ex,
                              target_sets: 3,
                              target_reps: '8-12',
                              intensity_type: 'rpe',
                              intensity_value: '8',
                              rest_sec: ex.default_rest_sec || 90,
                              notes: '',
                            },
                          ]);
                          setShowAddExPicker(false);
                        }}
                        className="w-full py-2.5 px-2 text-right flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                      >
                        <div>
                          <div className="text-sm font-bold text-slate-900 dark:text-white">
                            {ex.name_fa}
                          </div>
                          <div className="text-xs text-slate-500">
                            {ex.name_en} · {ex.primary_muscle}
                          </div>
                        </div>
                        <Plus className="w-4 h-4 text-[var(--accent)] shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <Reorder.Group
                axis="y"
                values={dayExercises}
                onReorder={setDayExercises}
                className="space-y-2.5"
              >
                {dayExercises.map((item, idx) => (
                  <Reorder.Item
                    key={item.uid}
                    value={item}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-3.5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <GripVertical className="w-4 h-4 text-slate-400 cursor-grab shrink-0" />
                        <span className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                          {formatNumber(idx + 1, profile.number_locale)}. {item.exercise?.name_fa}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveExercise(idx, -1)}
                          aria-label="بالا بردن"
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveExercise(idx, 1)}
                          aria-label="پایین بردن"
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDayExercises((prev) => prev.filter((x) => x.uid !== item.uid))
                          }
                          aria-label="حذف حرکت"
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-rose-500 hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      <label className="block">
                        <span className="text-[11px] text-slate-500">تعداد ست</span>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={item.target_sets}
                          onChange={(e) => {
                            const val = Math.max(1, Number(e.target.value) || 1);
                            setDayExercises((prev) =>
                              prev.map((x) => (x.uid === item.uid ? { ...x, target_sets: val } : x))
                            );
                          }}
                          className="mt-1 w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs font-mono-num"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-slate-500">بازه تکرار</span>
                        <input
                          type="text"
                          value={item.target_reps}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDayExercises((prev) =>
                              prev.map((x) => (x.uid === item.uid ? { ...x, target_reps: val } : x))
                            );
                          }}
                          className="mt-1 w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs font-mono-num"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-slate-500">نوع شدت</span>
                        <select
                          value={item.intensity_type}
                          onChange={(e) => {
                            const val = e.target.value as IntensityType;
                            setDayExercises((prev) =>
                              prev.map((x) => (x.uid === item.uid ? { ...x, intensity_type: val } : x))
                            );
                          }}
                          className="mt-1 w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 text-xs"
                        >
                          <option value="rpe">RPE</option>
                          <option value="percent">درصد 1RM</option>
                          <option value="rir">RIR</option>
                        </select>
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-slate-500">مقدار شدت</span>
                        <input
                          type="text"
                          value={item.intensity_value}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDayExercises((prev) =>
                              prev.map((x) => (x.uid === item.uid ? { ...x, intensity_value: val } : x))
                            );
                          }}
                          className="mt-1 w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs font-mono-num"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[11px] text-slate-500">استراحت (ثانیه)</span>
                        <input
                          type="number"
                          min={15}
                          step={15}
                          value={item.rest_sec}
                          onChange={(e) => {
                            const val = Math.max(15, Number(e.target.value) || 60);
                            setDayExercises((prev) =>
                              prev.map((x) => (x.uid === item.uid ? { ...x, rest_sec: val } : x))
                            );
                          }}
                          className="mt-1 w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs font-mono-num"
                        />
                      </label>
                    </div>

                    <input
                      type="text"
                      value={item.notes}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDayExercises((prev) =>
                          prev.map((x) => (x.uid === item.uid ? { ...x, notes: val } : x))
                        );
                      }}
                      placeholder="یادداشت یا نکته این حرکت در برنامه (اختیاری)..."
                      className="w-full min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs"
                    />
                  </Reorder.Item>
                ))}
              </Reorder.Group>
            </div>

            <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-3">
              <button
                type="button"
                onClick={handleSaveDay}
                disabled={busy}
                className="flex-1 min-h-[46px] rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-sm"
              >
                {busy ? 'در حال ذخیره...' : 'ذخیره تغییرات روز'}
              </button>
              <button
                type="button"
                onClick={() => setEditingDay(null)}
                className="min-h-[46px] px-5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-semibold"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
