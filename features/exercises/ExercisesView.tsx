'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Search,
  Plus,
  Dumbbell,
  Edit3,
  Trash2,
  X,
  Trophy,
  Info,
} from 'lucide-react';
import type {
  BootstrapPayload,
  Exercise,
  ExperienceLevel,
  MovementType,
  MuscleGroup,
} from '@/types/ironlog';
import { useToast } from '@/components/shared/ToastProvider';
import { convertFromKg, unitLabel } from '@/lib/fitness-math';
import { formatDate, formatNumber } from '@/lib/jalali';

interface ExercisesViewProps {
  data: BootstrapPayload;
  onRefreshData: (nextData: BootstrapPayload) => void;
}

const MUSCLE_GROUPS: ('همه' | MuscleGroup)[] = [
  'همه',
  'سینه',
  'پشت',
  'سرشانه',
  'جلو بازو',
  'پشت بازو',
  'پا',
  'همسترینگ',
  'ساق',
  'شکم',
  'کاردیو',
];

const DIFFICULTY_FA: Record<ExperienceLevel, string> = {
  beginner: 'مبتدی',
  intermediate: 'متوسط',
  advanced: 'پیشرفته',
};

const MOVEMENT_FA: Record<MovementType, string> = {
  compound: 'چندمفصلی',
  isolation: 'تک‌مفصلی',
  core: 'میان‌تنه',
  cardio: 'هوازی',
};

export function ExercisesView({ data, onRefreshData }: ExercisesViewProps) {
  const { showToast, confirmAction } = useToast();
  const { exercises, personalRecords, profile, sessions } = data;

  const [query, setQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState<'همه' | MuscleGroup>('همه');
  const [activeExercise, setActiveExercise] = useState<Exercise | null>(null);

  // Add / Edit modal
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [nameFa, setNameFa] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [primaryMuscle, setPrimaryMuscle] = useState<MuscleGroup>('سینه');
  const [secondaryMuscles, setSecondaryMuscles] = useState('');
  const [movementType, setMovementType] = useState<MovementType>('compound');
  const [equipment, setEquipment] = useState('دمبل');
  const [difficulty, setDifficulty] = useState<ExperienceLevel>('intermediate');
  const [formTips, setFormTips] = useState('');
  const [defaultRest, setDefaultRest] = useState(90);
  const [saving, setSaving] = useState(false);

  const prMap = useMemo(
    () => new Map(personalRecords.map((pr) => [pr.exercise_id, pr])),
    [personalRecords]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (selectedMuscle !== 'همه' && ex.primary_muscle !== selectedMuscle) return false;
      if (!q) return true;
      return (
        ex.name_fa.toLowerCase().includes(q) ||
        ex.name_en.toLowerCase().includes(q) ||
        ex.equipment.toLowerCase().includes(q) ||
        ex.secondary_muscles.toLowerCase().includes(q)
      );
    });
  }, [exercises, query, selectedMuscle]);

  const activeExerciseHistory = useMemo(() => {
    if (!activeExercise) return [];
    const list: {
      date: string;
      dayName: string;
      sets: { weight_kg: number; reps: number; is_pr: boolean; set_type?: string }[];
    }[] = [];
    for (const s of sessions) {
      const sets = s.sets.filter((st) => st.exercise_id === activeExercise.id);
      if (sets.length > 0) {
        list.push({ date: s.session_date, dayName: s.day_name, sets });
      }
    }
    return list.slice(0, 12);
  }, [activeExercise, sessions]);

  const openCreateModal = () => {
    setEditingId(null);
    setNameFa('');
    setNameEn('');
    setPrimaryMuscle('سینه');
    setSecondaryMuscles('');
    setMovementType('compound');
    setEquipment('دمبل');
    setDifficulty('intermediate');
    setFormTips('');
    setDefaultRest(90);
    setShowFormModal(true);
  };

  const openEditModal = (ex: Exercise) => {
    setEditingId(ex.id);
    setNameFa(ex.name_fa);
    setNameEn(ex.name_en);
    setPrimaryMuscle(ex.primary_muscle);
    setSecondaryMuscles(ex.secondary_muscles);
    setMovementType(ex.movement_type);
    setEquipment(ex.equipment);
    setDifficulty(ex.difficulty);
    setFormTips(ex.form_tips);
    setDefaultRest(ex.default_rest_sec);
    setShowFormModal(true);
  };

  const handleSaveExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameFa.trim()) {
      showToast('نام فارسی حرکت الزامی است.', 'warning');
      return;
    }
    setSaving(true);
    try {
      const url = editingId ? `/api/exercises/${editingId}` : '/api/exercises';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name_fa: nameFa.trim(),
          name_en: nameEn.trim(),
          primary_muscle: primaryMuscle,
          secondary_muscles: secondaryMuscles.trim(),
          movement_type: movementType,
          equipment: equipment.trim(),
          difficulty,
          form_tips: formTips.trim(),
          default_rest_sec: defaultRest,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onRefreshData(json);
      setShowFormModal(false);
      setActiveExercise(null);
      showToast(editingId ? 'حرکت ویرایش شد.' : 'حرکت شخصی اضافه شد.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ذخیره حرکت', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteExercise = async (ex: Exercise) => {
    const ok = await confirmAction({
      title: 'حذف حرکت',
      message: `آیا از حذف حرکت «${ex.name_fa}» اطمینان دارید؟`,
      confirmLabel: 'حذف',
      destructive: true,
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/exercises/${ex.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onRefreshData(json);
      setActiveExercise(null);
      showToast('حرکت حذف شد.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا', 'error');
    }
  };

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">کتابخانه حرکات</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            {formatNumber(exercises.length, profile.number_locale)} حرکت تخصصی بدنسازی با جستجوی دوزبانه و نکات فرم
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-sm flex items-center justify-center gap-2 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>افزودن حرکت شخصی</span>
        </button>
      </div>

      {/* Search + Muscle Filter */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجوی فارسی یا انگلیسی (مثلاً پرس سینه، Bench Press، اسکات، ددلیفت)..."
            className="w-full min-h-[48px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] pr-11 pl-4 text-sm focus:outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {MUSCLE_GROUPS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setSelectedMuscle(m)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors shrink-0 ${
                selectedMuscle === m
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'bg-white dark:bg-[#131720] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Exercises Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 p-10 text-center">
          <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
            حرکتی با این فیلتر پیدا نشد.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSelectedMuscle('همه');
            }}
            className="mt-3 text-xs font-bold text-[var(--accent)] hover:underline"
          >
            پاک کردن فیلترها
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filtered.map((ex) => {
            const pr = prMap.get(ex.id);
            return (
              <motion.button
                key={ex.id}
                type="button"
                onClick={() => setActiveExercise(ex)}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="min-w-0 text-right p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] hover:border-[var(--accent)] transition-all flex flex-col justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {ex.primary_muscle} · {MOVEMENT_FA[ex.movement_type]}
                      {ex.is_custom ? ' · شخصی' : ''}
                    </div>
                    <Dumbbell className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  </div>
                  <div className="mt-1.5 text-sm font-extrabold text-slate-900 dark:text-white">
                    {ex.name_fa}
                  </div>
                  {ex.name_en && (
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 dir-ltr text-right">
                      {ex.name_en}
                    </div>
                  )}
                </div>

                <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>{ex.equipment}</span>
                  {pr ? (
                    <span className="font-mono-num font-bold text-[var(--accent)] tabular-nums">
                      PR: {formatNumber(convertFromKg(pr.max_weight_kg, profile.unit), profile.number_locale)}{' '}
                      {unitLabel(profile.unit)}
                    </span>
                  ) : (
                    <span>{DIFFICULTY_FA[ex.difficulty]}</span>
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>
      )}

      {/* Exercise Detail Modal */}
      {activeExercise && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setActiveExercise(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-3xl bg-white dark:bg-[#131720] border border-slate-200 dark:border-slate-800 p-6 shadow-2xl my-8 space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {activeExercise.primary_muscle} · {MOVEMENT_FA[activeExercise.movement_type]} ·{' '}
                  {DIFFICULTY_FA[activeExercise.difficulty]}
                </div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white mt-1">
                  {activeExercise.name_fa}
                </h3>
                {activeExercise.name_en && (
                  <p className="text-xs text-slate-500 mt-0.5">{activeExercise.name_en}</p>
                )}
              </div>
              <button
                type="button"
                aria-label="بستن"
                onClick={() => setActiveExercise(null)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/70">
                <div className="text-slate-500">تجهیزات</div>
                <div className="font-bold text-slate-900 dark:text-white mt-1">
                  {activeExercise.equipment || 'نامشخص'}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/70">
                <div className="text-slate-500">عضلات کمکی</div>
                <div className="font-bold text-slate-900 dark:text-white mt-1">
                  {activeExercise.secondary_muscles || 'ندارد'}
                </div>
              </div>
            </div>

            {activeExercise.form_tips && (
              <div className="p-4 rounded-2xl bg-[var(--accent-soft)] text-xs text-slate-800 dark:text-slate-200 flex items-start gap-2.5 leading-relaxed">
                <Info className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                <span>{activeExercise.form_tips}</span>
              </div>
            )}

            {/* PR Summary */}
            {prMap.get(activeExercise.id) && (
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[var(--accent)]">
                  <Trophy className="w-4 h-4" />
                  <span>رکوردهای شخصی شما</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <div className="text-slate-500">بیشترین وزنه</div>
                    <div className="font-mono-num font-bold text-sm mt-0.5">
                      {formatNumber(
                        convertFromKg(prMap.get(activeExercise.id)!.max_weight_kg, profile.unit),
                        profile.number_locale
                      )}{' '}
                      {unitLabel(profile.unit)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">1RM تخمینی</div>
                    <div className="font-mono-num font-bold text-sm mt-0.5">
                      {formatNumber(
                        convertFromKg(prMap.get(activeExercise.id)!.best_e1rm_kg, profile.unit),
                        profile.number_locale
                      )}{' '}
                      {unitLabel(profile.unit)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">بیشترین تکرار</div>
                    <div className="font-mono-num font-bold text-sm mt-0.5">
                      {formatNumber(prMap.get(activeExercise.id)!.max_reps, profile.number_locale)}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Recent history */}
            {activeExerciseHistory.length > 0 && (
              <div>
                <div className="text-xs font-bold text-slate-500 mb-2">تاریخچه اجرا</div>
                <div className="max-h-40 overflow-y-auto space-y-2">
                  {activeExerciseHistory.map((h, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between text-xs py-2 border-b border-slate-100 dark:border-slate-800"
                    >
                      <span className="text-slate-600 dark:text-slate-300">
                        {formatDate(h.date, profile.calendar_type, profile.number_locale)}
                      </span>
                      <span className="font-mono-num font-semibold text-slate-900 dark:text-white">
                        {h.sets
                          .map(
                            (st) =>
                              `${st.set_type === 'warmup' ? 'گرم ' : ''}${formatNumber(
                                convertFromKg(st.weight_kg, profile.unit),
                                profile.number_locale
                              )}×${formatNumber(st.reps, profile.number_locale)}`
                          )
                          .join(' | ')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => openEditModal(activeExercise)}
                className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 hover:border-[var(--accent)]"
              >
                <Edit3 className="w-4 h-4" />
                <span>ویرایش حرکت</span>
              </button>
              {activeExercise.is_custom && (
                <button
                  type="button"
                  onClick={() => handleDeleteExercise(activeExercise)}
                  className="min-h-[44px] px-4 rounded-xl bg-rose-600 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>حذف</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Exercise Modal */}
      {showFormModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setShowFormModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#131720] border border-slate-200 dark:border-slate-800 p-6 shadow-2xl my-8"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                {editingId ? 'ویرایش حرکت' : 'افزودن حرکت شخصی جدید'}
              </h3>
              <button
                type="button"
                aria-label="بستن"
                onClick={() => setShowFormModal(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveExercise} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-semibold text-slate-500">نام فارسی *</span>
                  <input
                    type="text"
                    required
                    value={nameFa}
                    onChange={(e) => setNameFa(e.target.value)}
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-slate-500">نام انگلیسی</span>
                  <input
                    type="text"
                    value={nameEn}
                    onChange={(e) => setNameEn(e.target.value)}
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-semibold text-slate-500">عضله اصلی</span>
                  <select
                    value={primaryMuscle}
                    onChange={(e) => setPrimaryMuscle(e.target.value as MuscleGroup)}
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm"
                  >
                    {MUSCLE_GROUPS.filter((m) => m !== 'همه').map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-slate-500">نوع حرکت</span>
                  <select
                    value={movementType}
                    onChange={(e) => setMovementType(e.target.value as MovementType)}
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm"
                  >
                    <option value="compound">چندمفصلی</option>
                    <option value="isolation">تک‌مفصلی</option>
                    <option value="core">میان‌تنه</option>
                    <option value="cardio">هوازی</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-semibold text-slate-500">تجهیزات</span>
                  <input
                    type="text"
                    value={equipment}
                    onChange={(e) => setEquipment(e.target.value)}
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-slate-500">سطح دشواری</span>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as ExperienceLevel)}
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm"
                  >
                    <option value="beginner">مبتدی</option>
                    <option value="intermediate">متوسط</option>
                    <option value="advanced">پیشرفته</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-semibold text-slate-500">عضلات کمکی</span>
                  <input
                    type="text"
                    value={secondaryMuscles}
                    onChange={(e) => setSecondaryMuscles(e.target.value)}
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-slate-500">استراحت پیشنهادی (ثانیه)</span>
                  <input
                    type="number"
                    min={15}
                    step={15}
                    value={defaultRest}
                    onChange={(e) => setDefaultRest(Number(e.target.value) || 90)}
                    className="mt-1 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm font-mono-num"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-semibold text-slate-500">نکات فرم صحیح</span>
                <textarea
                  rows={2}
                  value={formTips}
                  onChange={(e) => setFormTips(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-3 text-sm"
                />
              </label>

              <button
                type="submit"
                disabled={saving}
                className="w-full min-h-[48px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-sm"
              >
                {saving ? 'در حال ذخیره...' : 'ذخیره حرکت'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
