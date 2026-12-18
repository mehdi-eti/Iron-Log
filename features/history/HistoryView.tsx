'use client';

import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Calendar,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Trash2,
  Edit3,
  Trophy,
  Clock,
  Dumbbell,
  X,
  Check,
  Flame,
  Search,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Layers,
  AlignJustify,
  FileText,
} from 'lucide-react';
import type {
  BootstrapPayload,
  Exercise,
  SetType,
  WorkoutSession,
  WorkoutSet,
} from '@/types/ironlog';
import {
  GREGORIAN_MONTHS_EN,
  GREGORIAN_MONTHS_FA,
  PERSIAN_MONTHS,
  PERSIAN_WEEKDAYS_SHORT,
  formatDate,
  formatNumber,
  getGregorianMonthLength,
  getJalaliMonthLength,
  getTodayISO,
  isoToCalendarParts,
  jalaliToGregorian,
} from '@/lib/jalali';
import { convertFromKg, convertToKg, unitLabel } from '@/lib/fitness-math';
import { useToast } from '@/components/shared/ToastProvider';
import { DatePickerField } from '@/components/shared/DatePickerField';

interface HistoryViewProps {
  data: BootstrapPayload;
  onRefreshData: (nextData: BootstrapPayload) => void;
}

export function HistoryView({ data, onRefreshData }: HistoryViewProps) {
  const { showToast, confirmAction } = useToast();
  const { profile, sessions, exercises } = data;

  const initialParts = useMemo(
    () => isoToCalendarParts(getTodayISO(), profile.calendar_type),
    [profile.calendar_type]
  );

  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedDateISO, setSelectedDateISO] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sessionFilter, setSessionFilter] = useState<'all' | 'pr' | 'warmup'>('all');
  const [dayFilter, setDayFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date_desc' | 'volume_desc' | 'duration_desc' | 'pr_desc'>(
    'date_desc'
  );
  const [densityMode, setDensityMode] = useState<'detailed' | 'compact'>('detailed');
  const [toggledSessionIds, setToggledSessionIds] = useState<number[]>([]);

  const { viewYear, viewMonth } = useMemo(() => {
    const totalMonths = initialParts.year * 12 + (initialParts.month - 1) + monthOffset;
    return {
      viewYear: Math.floor(totalMonths / 12),
      viewMonth: (totalMonths % 12) + 1,
    };
  }, [initialParts.year, initialParts.month, monthOffset]);

  // Edit session modal
  const [editingSession, setEditingSession] = useState<WorkoutSession | null>(null);
  const [editDayName, setEditDayName] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editDuration, setEditDuration] = useState(45);
  const [editNotes, setEditNotes] = useState('');
  const [editSets, setEditSets] = useState<
    {
      id: string;
      exercise_id: number;
      name_fa: string;
      set_number: number;
      weight: number;
      reps: number;
      rpe: number;
      status: WorkoutSet['status'];
      set_type: SetType;
    }[]
  >([]);
  const [showAddEditEx, setShowAddEditEx] = useState(false);
  const [editExSearch, setEditExSearch] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const sessionDatesSet = useMemo(
    () => new Set(sessions.map((s) => s.session_date)),
    [sessions]
  );

  // Build Jalali or Gregorian month calendar cells (accurate leap year Esfand included)
  const calendarCells = useMemo(() => {
    const cells: { dayNum: number | null; iso: string | null }[] = [];
    if (profile.calendar_type === 'jalali') {
      const daysInMonth = getJalaliMonthLength(viewYear, viewMonth);
      const firstGreg = jalaliToGregorian(viewYear, viewMonth, 1);
      const firstDt = new Date(firstGreg.gy, firstGreg.gm - 1, firstGreg.gd);
      const startOffset = (firstDt.getDay() + 1) % 7;
      for (let i = 0; i < startOffset; i++) {
        cells.push({ dayNum: null, iso: null });
      }
      for (let d = 1; d <= daysInMonth; d++) {
        const g = jalaliToGregorian(viewYear, viewMonth, d);
        const iso = `${g.gy}-${String(g.gm).padStart(2, '0')}-${String(g.gd).padStart(2, '0')}`;
        cells.push({ dayNum: d, iso });
      }
    } else {
      const daysInMonth = getGregorianMonthLength(viewYear, viewMonth);
      const firstDt = new Date(viewYear, viewMonth - 1, 1);
      const startOffset = firstDt.getDay();
      for (let i = 0; i < startOffset; i++) {
        cells.push({ dayNum: null, iso: null });
      }
      for (let d = 1; d <= daysInMonth; d++) {
        const iso = `${viewYear}-${String(viewMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        cells.push({ dayNum: d, iso });
      }
    }
    return cells;
  }, [viewYear, viewMonth, profile.calendar_type]);

  const calendarMonthLabel =
    profile.calendar_type === 'jalali'
      ? PERSIAN_MONTHS[viewMonth - 1]
      : profile.number_locale === 'en'
        ? GREGORIAN_MONTHS_EN[viewMonth - 1]
        : GREGORIAN_MONTHS_FA[viewMonth - 1];

  const exerciseMap = useMemo(() => {
    const map = new Map<number, Exercise>();
    for (const ex of exercises) {
      map.set(ex.id, ex);
    }
    return map;
  }, [exercises]);

  const uniqueDayNames = useMemo(() => {
    const names = new Set<string>();
    for (const s of sessions) {
      if (s.day_name?.trim()) names.add(s.day_name.trim());
    }
    return Array.from(names);
  }, [sessions]);

  const baseMatchedSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sessions.filter((s) => {
      if (selectedDateISO && s.session_date !== selectedDateISO) return false;
      if (dayFilter !== 'all' && s.day_name.trim() !== dayFilter) return false;
      if (!q) return true;
      const inDayOrNotes =
        s.day_name.toLowerCase().includes(q) || s.notes.toLowerCase().includes(q);
      const inExercises = s.sets.some((st) => {
        const ex = exerciseMap.get(st.exercise_id);
        return (
          (st.exercise_name_fa || '').toLowerCase().includes(q) ||
          (st.exercise_name_en || '').toLowerCase().includes(q) ||
          (ex?.primary_muscle || '').toLowerCase().includes(q)
        );
      });
      return inDayOrNotes || inExercises;
    });
  }, [sessions, selectedDateISO, dayFilter, searchQuery, exerciseMap]);

  const filterCounts = useMemo(() => {
    let pr = 0;
    let warmup = 0;
    for (const s of baseMatchedSessions) {
      if (s.sets.some((st) => st.is_pr)) pr += 1;
      if (s.sets.some((st) => st.set_type === 'warmup')) warmup += 1;
    }
    return {
      all: baseMatchedSessions.length,
      pr,
      warmup,
    };
  }, [baseMatchedSessions]);

  const visibleSessions = useMemo(() => {
    const filtered = baseMatchedSessions.filter((s) => {
      if (sessionFilter === 'pr' && !s.sets.some((st) => st.is_pr)) return false;
      if (sessionFilter === 'warmup' && !s.sets.some((st) => st.set_type === 'warmup')) return false;
      return true;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      if (sortBy === 'volume_desc') {
        if (b.total_volume_kg !== a.total_volume_kg) return b.total_volume_kg - a.total_volume_kg;
      } else if (sortBy === 'duration_desc') {
        if (b.duration_min !== a.duration_min) return b.duration_min - a.duration_min;
      } else if (sortBy === 'pr_desc') {
        const aPr = a.sets.filter((st) => st.is_pr).length;
        const bPr = b.sets.filter((st) => st.is_pr).length;
        if (bPr !== aPr) return bPr - aPr;
      }
      if (b.session_date !== a.session_date) return b.session_date.localeCompare(a.session_date);
      return b.id - a.id;
    });
    return sorted;
  }, [baseMatchedSessions, sessionFilter, sortBy]);

  const filteredSummary = useMemo(() => {
    let totalVolumeKg = 0;
    let totalPrs = 0;
    let totalDuration = 0;
    for (const s of visibleSessions) {
      totalVolumeKg += s.total_volume_kg;
      totalDuration += s.duration_min;
      totalPrs += s.sets.filter((st) => st.is_pr).length;
    }
    return {
      count: visibleSessions.length,
      totalVolumeKg,
      totalPrs,
      avgDuration: visibleSessions.length > 0 ? Math.round(totalDuration / visibleSessions.length) : 0,
    };
  }, [visibleSessions]);

  const hasActiveFilters = Boolean(
    selectedDateISO ||
      searchQuery.trim() ||
      sessionFilter !== 'all' ||
      dayFilter !== 'all' ||
      sortBy !== 'date_desc'
  );

  const resetAllFilters = () => {
    setSelectedDateISO(null);
    setSearchQuery('');
    setSessionFilter('all');
    setDayFilter('all');
    setSortBy('date_desc');
  };

  const toggleSessionExpanded = (sessionId: number) => {
    setToggledSessionIds((prev) =>
      prev.includes(sessionId) ? prev.filter((id) => id !== sessionId) : [...prev, sessionId]
    );
  };

  const handleDensityChange = (mode: 'detailed' | 'compact') => {
    setDensityMode(mode);
    setToggledSessionIds([]);
  };

  const filteredModalExercises = useMemo(() => {
    const q = editExSearch.trim().toLowerCase();
    if (!q) return exercises;
    return exercises.filter(
      (e) =>
        e.name_fa.toLowerCase().includes(q) ||
        e.name_en.toLowerCase().includes(q) ||
        e.primary_muscle.toLowerCase().includes(q)
    );
  }, [exercises, editExSearch]);

  // Previous session comparison helper (always compares against most recent prior matching day_name)
  const getPreviousVolumeDiff = (sess: WorkoutSession): number | null => {
    const candidates = sessions
      .filter((s) => s.id !== sess.id && s.day_name === sess.day_name && s.session_date < sess.session_date)
      .sort((a, b) => b.session_date.localeCompare(a.session_date));
    const prev = candidates[0];
    if (!prev || prev.total_volume_kg <= 0) return null;
    return Math.round(((sess.total_volume_kg - prev.total_volume_kg) / prev.total_volume_kg) * 100);
  };

  const openEditModal = (sess: WorkoutSession) => {
    setEditingSession(sess);
    setEditDayName(sess.day_name);
    setEditDate(sess.session_date);
    setEditDuration(sess.duration_min);
    setEditNotes(sess.notes);
    setShowAddEditEx(false);
    setEditExSearch('');
    setEditSets(
      sess.sets.map((st) => ({
        id: `db-${st.id}`,
        exercise_id: st.exercise_id,
        name_fa: st.exercise_name_fa || 'حرکت',
        set_number: st.set_number,
        weight: convertFromKg(st.weight_kg, profile.unit),
        reps: st.reps,
        rpe: st.rpe ?? 8,
        status: st.status,
        set_type: st.set_type === 'warmup' ? 'warmup' : 'normal',
      }))
    );
  };

  const handleAddSetForExercise = (exerciseId: number, nameFa: string) => {
    const sameEx = editSets.filter((s) => s.exercise_id === exerciseId);
    const last = sameEx[sameEx.length - 1];
    const nextNum = sameEx.length + 1;
    setEditSets((prev) => [
      ...prev,
      {
        id: `new-${Date.now()}-${Math.random()}`,
        exercise_id: exerciseId,
        name_fa: nameFa,
        set_number: nextNum,
        weight: last?.weight ?? (profile.unit === 'kg' ? 20 : 45),
        reps: last?.reps ?? 10,
        rpe: last?.rpe ?? 8,
        status: 'completed',
        set_type: 'normal',
      },
    ]);
  };

  const handleAddExerciseToEditSession = (ex: Exercise) => {
    setEditSets((prev) => [
      ...prev,
      {
        id: `new-ex-${Date.now()}-${Math.random()}`,
        exercise_id: ex.id,
        name_fa: ex.name_fa,
        set_number: 1,
        weight: profile.unit === 'kg' ? 20 : 45,
        reps: 10,
        rpe: 8,
        status: 'completed',
        set_type: 'normal',
      },
    ]);
    setShowAddEditEx(false);
    setEditExSearch('');
  };

  const handleSaveEdit = async () => {
    if (!editingSession) return;
    setSavingEdit(true);
    try {
      // Re-index set_number cleanly per exercise
      const exCounters = new Map<number, number>();
      const normalizedSets = editSets.map((st) => {
        const count = (exCounters.get(st.exercise_id) ?? 0) + 1;
        exCounters.set(st.exercise_id, count);
        return {
          exercise_id: st.exercise_id,
          set_number: count,
          weight_kg: convertToKg(st.weight, profile.unit),
          reps: st.reps,
          rpe: st.rpe,
          status: st.status,
          set_type: st.set_type,
        };
      });

      const res = await fetch(`/api/sessions/${editingSession.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          day_name: editDayName,
          session_date: editDate,
          duration_min: editDuration,
          notes: editNotes,
          sets: normalizedSets,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onRefreshData(json);
      setEditingSession(null);
      showToast('جلسه با موفقیت ویرایش شد و رکوردها به‌روز شدند.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ویرایش جلسه', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteSession = async (sess: WorkoutSession) => {
    const ok = await confirmAction({
      title: 'حذف جلسه تمرین',
      message: `جلسه «${sess.day_name}» در تاریخ ${formatDate(
        sess.session_date,
        profile.calendar_type,
        profile.number_locale
      )} حذف شود؟ رکوردهای شخصی مرتبط دوباره محاسبه می‌شوند.`,
      confirmLabel: 'حذف جلسه',
      destructive: true,
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/sessions/${sess.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onRefreshData(json);
      showToast('جلسه تمرین حذف شد.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در حذف', 'error');
    }
  };

  const prevMonth = () => setMonthOffset((m) => m - 1);

  const nextMonth = () => setMonthOffset((m) => m + 1);

  const weekdayHeaders =
    profile.calendar_type === 'jalali'
      ? [
          PERSIAN_WEEKDAYS_SHORT[6],
          PERSIAN_WEEKDAYS_SHORT[0],
          PERSIAN_WEEKDAYS_SHORT[1],
          PERSIAN_WEEKDAYS_SHORT[2],
          PERSIAN_WEEKDAYS_SHORT[3],
          PERSIAN_WEEKDAYS_SHORT[4],
          PERSIAN_WEEKDAYS_SHORT[5],
        ]
      : profile.number_locale === 'en'
        ? ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
        : [
            PERSIAN_WEEKDAYS_SHORT[0],
            PERSIAN_WEEKDAYS_SHORT[1],
            PERSIAN_WEEKDAYS_SHORT[2],
            PERSIAN_WEEKDAYS_SHORT[3],
            PERSIAN_WEEKDAYS_SHORT[4],
            PERSIAN_WEEKDAYS_SHORT[5],
            PERSIAN_WEEKDAYS_SHORT[6],
          ];

  return (
    <div className="w-full space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">تاریخچه و تقویم تمرین</h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          مرور روزهای تمرین‌شده، مقایسه حجم با جلسه قبل و ویرایش کامل ست‌ها
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Monthly Calendar */}
        <section className="lg:col-span-5 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <button
              type="button"
              aria-label="ماه قبل"
              onClick={prevMonth}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="text-sm font-black flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[var(--accent)]" />
              <span>
                {calendarMonthLabel}{' '}
                {formatNumber(viewYear, profile.number_locale, 0).replace(/،|,/g, '')}
              </span>
            </div>
            <button
              type="button"
              aria-label="ماه بعد"
              onClick={nextMonth}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-slate-400">
            {weekdayHeaders.map((w, i) => (
              <div key={i} className="py-1">
                {w}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {calendarCells.map((cell, idx) => {
              if (!cell.dayNum || !cell.iso) return <div key={idx} className="h-10" />;
              const hasWorkout = sessionDatesSet.has(cell.iso);
              const isToday = cell.iso === getTodayISO();
              const isSelected = selectedDateISO === cell.iso;

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() =>
                    setSelectedDateISO(isSelected ? null : cell.iso)
                  }
                  className={`h-10 rounded-xl text-xs font-mono-num font-bold transition-all flex items-center justify-center ${
                    isSelected
                      ? 'ring-2 ring-slate-900 dark:ring-white bg-[var(--accent)] text-[var(--accent-fg)]'
                      : hasWorkout
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : isToday
                      ? 'border border-[var(--accent)] text-[var(--accent)]'
                      : 'bg-slate-50 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {formatNumber(cell.dayNum, profile.number_locale)}
                </button>
              );
            })}
          </div>

          {selectedDateISO && (
            <button
              type="button"
              onClick={() => setSelectedDateISO(null)}
              className="w-full min-h-[38px] rounded-xl text-xs font-bold text-[var(--accent)] hover:underline"
            >
              نمایش همه جلسات
            </button>
          )}
        </section>

        {/* Sessions List */}
        <section className="lg:col-span-7 space-y-4">
          {/* Unified Monitoring, Search & Filter Toolbar */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#131720] overflow-hidden">
            <div className="p-3 sm:p-3.5 space-y-2.5">
              {/* Row 1: Search + Day Filter + Sort */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div className="relative sm:col-span-6">
                  <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="جستجوی حرکت، عضله، روز تمرین یا یادداشت..."
                    className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 pr-9 pl-8 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[var(--accent)] transition-colors"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      aria-label="پاک کردن جستجو"
                      onClick={() => setSearchQuery('')}
                      className="absolute left-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="sm:col-span-3">
                  <select
                    aria-label="فیلتر بر اساس روز تمرینی"
                    value={dayFilter}
                    onChange={(e) => setDayFilter(e.target.value)}
                    className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 px-3 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[var(--accent)]"
                  >
                    <option value="all">همه روزهای تمرینی</option>
                    {uniqueDayNames.map((day) => (
                      <option key={day} value={day}>
                        {day}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <select
                    aria-label="مرتب‌سازی جلسات"
                    value={sortBy}
                    onChange={(e) =>
                      setSortBy(
                        e.target.value as 'date_desc' | 'volume_desc' | 'duration_desc' | 'pr_desc'
                      )
                    }
                    className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 px-3 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[var(--accent)]"
                  >
                    <option value="date_desc">جدیدترین تاریخ</option>
                    <option value="volume_desc">بیشترین حجم</option>
                    <option value="duration_desc">طولانی‌ترین زمان</option>
                    <option value="pr_desc">بیشترین رکورد (PR)</option>
                  </select>
                </div>
              </div>

              {/* Row 2: Segmented Type Filters + Density Mode */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900/90 border border-slate-200/70 dark:border-slate-800/80 overflow-x-auto max-w-full">
                  {(
                    [
                      { id: 'all', label: 'همه', count: filterCounts.all },
                      { id: 'pr', label: 'دارای رکورد', count: filterCounts.pr },
                      { id: 'warmup', label: 'دارای گرم‌کردن', count: filterCounts.warmup },
                    ] as const
                  ).map((f) => {
                    const active = sessionFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setSessionFilter(f.id)}
                        className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors ${
                          active
                            ? 'bg-white dark:bg-[#1a202c] text-slate-900 dark:text-white shadow-sm'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        <span>{f.label}</span>
                        <span
                          className={`font-mono-num tabular-nums text-[10px] ${
                            active ? 'text-[var(--accent)]' : 'text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          {formatNumber(f.count, profile.number_locale)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900/90 border border-slate-200/70 dark:border-slate-800/80 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleDensityChange('detailed')}
                    className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors ${
                      densityMode === 'detailed'
                        ? 'bg-white dark:bg-[#1a202c] text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>نمای کامل</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDensityChange('compact')}
                    className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors ${
                      densityMode === 'compact'
                        ? 'bg-white dark:bg-[#1a202c] text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    <AlignJustify className="w-3.5 h-3.5" />
                    <span>نمای فشرده</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Monitoring Telemetry Bar */}
            <div className="px-3.5 py-2 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/40 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>
                  نمایش{' '}
                  <strong className="font-mono-num tabular-nums text-slate-800 dark:text-slate-200">
                    {formatNumber(filteredSummary.count, profile.number_locale)}
                  </strong>{' '}
                  جلسه
                </span>
                <span>·</span>
                <span>
                  حجم کل:{' '}
                  <strong className="font-mono-num tabular-nums text-slate-800 dark:text-slate-200">
                    {formatNumber(
                      Math.round(convertFromKg(filteredSummary.totalVolumeKg, profile.unit)),
                      profile.number_locale
                    )}{' '}
                    {unitLabel(profile.unit)}
                  </strong>
                </span>
                {filteredSummary.count > 0 && (
                  <>
                    <span>·</span>
                    <span>
                      میانگین زمان:{' '}
                      <strong className="font-mono-num tabular-nums text-slate-800 dark:text-slate-200">
                        {formatNumber(filteredSummary.avgDuration, profile.number_locale)}
                      </strong>{' '}
                      دقیقه
                    </span>
                  </>
                )}
                {filteredSummary.totalPrs > 0 && (
                  <>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 font-bold text-[var(--accent)]">
                      <Trophy className="w-3 h-3" />
                      <span className="font-mono-num tabular-nums">
                        {formatNumber(filteredSummary.totalPrs, profile.number_locale)}
                      </span>{' '}
                      رکورد (PR)
                    </span>
                  </>
                )}
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-[11px] font-bold text-[var(--accent)] hover:underline whitespace-nowrap shrink-0"
                >
                  پاک‌سازی فیلترها
                </button>
              )}
            </div>
          </div>

          {visibleSessions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-white/50 dark:bg-[#131720]/50 p-10 text-center space-y-3">
              <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
                {selectedDateISO
                  ? 'در این تاریخ جلسه‌ای ثبت نشده است (روز استراحت).'
                  : hasActiveFilters
                    ? 'هیچ جلسه‌ای با فیلترها یا جستجوی فعلی مطابقت ندارد.'
                    : 'هنوز هیچ جلسه تمرینی ثبت نشده است.'}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex items-center justify-center min-h-[36px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  نمایش همه جلسات
                </button>
              )}
            </div>
          ) : (
            visibleSessions.map((sess, idx) => {
              const diffPct = getPreviousVolumeDiff(sess);
              const prSetsCount = sess.sets.filter((s) => s.is_pr).length;
              const workingSets = sess.sets.filter((s) => s.set_type !== 'warmup');
              const warmupCount = sess.sets.length - workingSets.length;
              const isExpanded =
                densityMode === 'detailed'
                  ? !toggledSessionIds.includes(sess.id)
                  : toggledSessionIds.includes(sess.id);

              // Group sets by exercise (preserving insertion order)
              const grouped = new Map<
                number,
                {
                  name: string;
                  muscle: string;
                  sets: WorkoutSet[];
                  peakWeightKg: number;
                  volumeKg: number;
                  hasPr: boolean;
                }
              >();

              let maxSessionWeightKg = 0;
              const sessionMuscles = new Set<string>();

              for (const st of sess.sets) {
                const exMeta = exerciseMap.get(st.exercise_id);
                const muscle = exMeta?.primary_muscle || '';
                if (muscle) sessionMuscles.add(muscle);
                if (st.set_type !== 'warmup' && st.weight_kg > maxSessionWeightKg) {
                  maxSessionWeightKg = st.weight_kg;
                }

                const existing = grouped.get(st.exercise_id) ?? {
                  name: st.exercise_name_fa || exMeta?.name_fa || `حرکت ${st.exercise_id}`,
                  muscle,
                  sets: [],
                  peakWeightKg: 0,
                  volumeKg: 0,
                  hasPr: false,
                };
                existing.sets.push(st);
                if (st.set_type !== 'warmup') {
                  if (st.weight_kg > existing.peakWeightKg) existing.peakWeightKg = st.weight_kg;
                  existing.volumeKg += st.weight_kg * st.reps;
                  if (st.is_pr) existing.hasPr = true;
                }
                grouped.set(st.exercise_id, existing);
              }

              const exerciseGroups = Array.from(grouped.entries());
              const muscleSummary = Array.from(sessionMuscles).slice(0, 2).join('، ');

              return (
                <motion.div
                  key={sess.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18, delay: Math.min(idx * 0.025, 0.2) }}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#131720] hover:border-slate-300 dark:hover:border-slate-700 transition-colors overflow-hidden"
                >
                  {/* Card Header */}
                  <div className="px-4 sm:px-5 pt-4 pb-3.5 flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>
                          {formatDate(
                            sess.session_date,
                            profile.calendar_type,
                            profile.number_locale,
                            'long'
                          )}
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 font-mono-num tabular-nums">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {formatNumber(sess.duration_min, profile.number_locale)} دقیقه
                        </span>
                        {muscleSummary && (
                          <>
                            <span>·</span>
                            <span className="text-slate-600 dark:text-slate-300 font-medium">
                              {muscleSummary}
                            </span>
                          </>
                        )}
                        {prSetsCount > 0 && (
                          <>
                            <span>·</span>
                            <span className="font-bold text-[var(--accent)] inline-flex items-center gap-1 font-mono-num tabular-nums">
                              <Trophy className="w-3.5 h-3.5" />
                              {formatNumber(prSetsCount, profile.number_locale)} PR
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-1 truncate">
                        {sess.day_name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={isExpanded ? 'بستن جزئیات حرکات' : 'نمایش جزئیات حرکات'}
                        onClick={() => toggleSessionExpanded(sess.id)}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        aria-label="ویرایش جلسه"
                        onClick={() => openEditModal(sess)}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-slate-500 hover:text-[var(--accent)] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="حذف جلسه"
                        onClick={() => handleDeleteSession(sess)}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-slate-500 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Unified 4-Cell Hairline KPI Strip */}
                  <div className="border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/40 grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-slate-100 dark:divide-slate-800/80">
                    <div className="px-4 py-2.5">
                      <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500">
                        حجم ست‌های اصلی
                      </div>
                      <div className="mt-0.5 text-sm font-black font-mono-num tabular-nums text-slate-900 dark:text-white flex items-center gap-1.5">
                        <Dumbbell className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                        <span>
                          {formatNumber(
                            Math.round(convertFromKg(sess.total_volume_kg, profile.unit)),
                            profile.number_locale
                          )}{' '}
                          <span className="text-[11px] font-bold text-slate-500">
                            {unitLabel(profile.unit)}
                          </span>
                        </span>
                      </div>
                    </div>

                    <div className="px-4 py-2.5">
                      <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500">
                        روند جلسه مشابه
                      </div>
                      <div className="mt-0.5 text-xs font-extrabold font-mono-num tabular-nums">
                        {diffPct === null ? (
                          <span className="text-slate-400 dark:text-slate-500 font-semibold">
                            اولین ثبت
                          </span>
                        ) : diffPct > 0 ? (
                          <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400">
                            <ArrowUpRight className="w-3.5 h-3.5" />
                            +{formatNumber(diffPct, profile.number_locale)}٪
                          </span>
                        ) : diffPct < 0 ? (
                          <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400">
                            <ArrowDownRight className="w-3.5 h-3.5" />
                            {formatNumber(diffPct, profile.number_locale)}٪
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-slate-500">
                            <Minus className="w-3 h-3" />
                            ثابت
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="px-4 py-2.5">
                      <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500">
                        ساختار تمرین
                      </div>
                      <div className="mt-0.5 text-xs font-extrabold font-mono-num tabular-nums text-slate-800 dark:text-slate-200">
                        {formatNumber(exerciseGroups.length, profile.number_locale)} حرکت ·{' '}
                        {formatNumber(workingSets.length, profile.number_locale)} ست
                        {warmupCount > 0 && (
                          <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400 mr-1">
                            (+{formatNumber(warmupCount, profile.number_locale)} گرم)
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="px-4 py-2.5">
                      <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500">
                        سنگین‌ترین / رکورد
                      </div>
                      <div className="mt-0.5 text-xs font-extrabold font-mono-num tabular-nums text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        {prSetsCount > 0 ? (
                          <span className="inline-flex items-center gap-1 text-[var(--accent)]">
                            <Trophy className="w-3.5 h-3.5 shrink-0" />
                            {formatNumber(prSetsCount, profile.number_locale)} PR
                          </span>
                        ) : maxSessionWeightKg > 0 ? (
                          <span>
                            {formatNumber(
                              convertFromKg(maxSessionWeightKg, profile.unit),
                              profile.number_locale
                            )}{' '}
                            <span className="text-[11px] font-bold text-slate-500">
                              {unitLabel(profile.unit)}
                            </span>
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Structured Exercise Ledger */}
                  {isExpanded && exerciseGroups.length > 0 && (
                    <div className="border-t border-slate-100 dark:border-slate-800/80">
                      <div className="px-4 sm:px-5 py-2 bg-slate-50/40 dark:bg-slate-900/25 border-b border-slate-100 dark:border-slate-800/70 hidden sm:grid sm:grid-cols-12 gap-3 text-[10px] font-bold text-slate-400 dark:text-slate-500">
                        <span className="col-span-4">حرکت</span>
                        <span className="col-span-6">ست‌ها (وزنه × تکرار)</span>
                        <span className="col-span-2 text-left">اوج / حجم</span>
                      </div>

                      <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                        {exerciseGroups.map(([exId, group]) => (
                          <div
                            key={exId}
                            className="px-4 sm:px-5 py-3 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-3 items-start sm:items-center hover:bg-slate-50/60 dark:hover:bg-slate-900/30 transition-colors"
                          >
                            {/* Exercise Name & Muscle */}
                            <div className="sm:col-span-4 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-extrabold text-xs sm:text-[13px] text-slate-900 dark:text-slate-100 truncate">
                                  {group.name}
                                </span>
                                {group.hasPr && (
                                  <Trophy
                                    aria-label="دارای رکورد شخصی"
                                    className="w-3.5 h-3.5 text-[var(--accent)] shrink-0"
                                  />
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 flex items-center gap-1.5">
                                {group.muscle && <span>{group.muscle}</span>}
                                {group.muscle && <span>·</span>}
                                <span className="font-mono-num tabular-nums">
                                  {formatNumber(group.sets.length, profile.number_locale)} ست
                                </span>
                              </div>
                            </div>

                            {/* Sets Monospace Sequence */}
                            <div className="sm:col-span-6 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono-num tabular-nums text-xs">
                              {group.sets.map((st, sIdx) => {
                                const isWarmup = st.set_type === 'warmup';
                                return (
                                  <React.Fragment key={st.id}>
                                    <span
                                      className={`inline-flex items-center gap-1 ${
                                        isWarmup
                                          ? 'text-amber-600 dark:text-amber-400 font-semibold'
                                          : st.is_pr
                                            ? 'text-[var(--accent)] font-black'
                                            : 'text-slate-700 dark:text-slate-300 font-semibold'
                                      }`}
                                    >
                                      {isWarmup && (
                                        <span className="text-[10px] font-sans font-bold">گرم:</span>
                                      )}
                                      <span dir="ltr">
                                        {formatNumber(
                                          convertFromKg(st.weight_kg, profile.unit),
                                          profile.number_locale
                                        )}
                                        ×{formatNumber(st.reps, profile.number_locale)}
                                        {!isWarmup && st.is_pr ? '★' : ''}
                                      </span>
                                    </span>
                                    {sIdx < group.sets.length - 1 && (
                                      <span className="text-slate-300 dark:text-slate-700 select-none">
                                        ·
                                      </span>
                                    )}
                                  </React.Fragment>
                                );
                              })}
                            </div>

                            {/* Peak Weight & Exercise Volume */}
                            <div className="sm:col-span-2 flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 sm:gap-0.5 font-mono-num tabular-nums">
                              <span className="text-xs font-black text-slate-900 dark:text-white">
                                {group.peakWeightKg > 0
                                  ? `${formatNumber(
                                      convertFromKg(group.peakWeightKg, profile.unit),
                                      profile.number_locale
                                    )} ${unitLabel(profile.unit)}`
                                  : '—'}
                              </span>
                              <span className="text-[10px] text-slate-400 dark:text-slate-500">
                                حجم:{' '}
                                {formatNumber(
                                  Math.round(convertFromKg(group.volumeKg, profile.unit)),
                                  profile.number_locale
                                )}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Session Notes Footer */}
                  {isExpanded && sess.notes && (
                    <div className="px-4 sm:px-5 py-2.5 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/40 dark:bg-slate-900/30 flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400">
                      <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span>{sess.notes}</span>
                    </div>
                  )}
                </motion.div>
              );
            })
          )}
        </section>
      </div>

      {/* Edit Session Modal */}
      {editingSession && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setEditingSession(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-3xl bg-white dark:bg-[#131720] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-black">ویرایش جلسه تمرین</h3>
              <button
                type="button"
                aria-label="بستن"
                onClick={() => setEditingSession(null)}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block">
                  <span className="text-xs text-slate-500">عنوان</span>
                  <input
                    type="text"
                    value={editDayName}
                    onChange={(e) => setEditDayName(e.target.value)}
                    className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm"
                  />
                </label>
                <div className="block">
                  <span className="text-xs text-slate-500 block mb-1">تاریخ</span>
                  <DatePickerField
                    value={editDate}
                    onChange={setEditDate}
                    calendarType={profile.calendar_type}
                    locale={profile.number_locale}
                  />
                </div>
                <label className="block">
                  <span className="text-xs text-slate-500">مدت (دقیقه)</span>
                  <input
                    type="number"
                    value={editDuration}
                    onChange={(e) => setEditDuration(Number(e.target.value) || 45)}
                    className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm font-mono-num"
                  />
                </label>
              </div>

              {/* Column headers for sets */}
              <div className="grid grid-cols-12 gap-1.5 px-2 text-[10px] font-bold text-slate-400 text-center">
                <span className="col-span-3 text-right">حرکت</span>
                <span className="col-span-2">نوع</span>
                <span className="col-span-2">وزنه</span>
                <span className="col-span-2">تکرار</span>
                <span className="col-span-2">RPE</span>
                <span className="col-span-1">حذف</span>
              </div>

              <div className="space-y-2">
                {editSets.map((st, idx) => {
                  const isLastOfExercise =
                    idx === editSets.length - 1 ||
                    editSets[idx + 1]?.exercise_id !== st.exercise_id;
                  return (
                    <div key={st.id} className="space-y-1.5">
                      <div
                        className={`grid grid-cols-12 gap-1.5 items-center p-2 rounded-xl text-xs ${
                          st.set_type === 'warmup'
                            ? 'bg-amber-500/10 border border-amber-500/25'
                            : 'bg-slate-50 dark:bg-slate-900/70'
                        }`}
                      >
                        <span className="col-span-3 font-bold truncate" title={st.name_fa}>
                          {st.name_fa}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setEditSets((prev) =>
                              prev.map((x, i) =>
                                i === idx
                                  ? { ...x, set_type: x.set_type === 'warmup' ? 'normal' : 'warmup' }
                                  : x
                              )
                            )
                          }
                          title="تغییر نوع ست بین اصلی و گرم‌کردن"
                          className={`col-span-2 min-h-[34px] px-1 rounded-lg font-bold text-[11px] flex items-center justify-center gap-0.5 border ${
                            st.set_type === 'warmup'
                              ? 'border-amber-500/40 bg-amber-500/20 text-amber-700 dark:text-amber-300'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {st.set_type === 'warmup' && <Flame className="w-3 h-3 shrink-0" />}
                          <span>{st.set_type === 'warmup' ? 'گرم' : 'اصلی'}</span>
                        </button>
                        <input
                          type="number"
                          step="0.5"
                          value={st.weight}
                          onChange={(e) =>
                            setEditSets((prev) =>
                              prev.map((x, i) =>
                                i === idx ? { ...x, weight: Number(e.target.value) || 0 } : x
                              )
                            )
                          }
                          className="col-span-2 min-h-[34px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-1 text-center font-mono-num"
                        />
                        <input
                          type="number"
                          value={st.reps}
                          onChange={(e) =>
                            setEditSets((prev) =>
                              prev.map((x, i) =>
                                i === idx ? { ...x, reps: Number(e.target.value) || 0 } : x
                              )
                            )
                          }
                          className="col-span-2 min-h-[34px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-1 text-center font-mono-num"
                        />
                        <select
                          value={st.rpe}
                          onChange={(e) =>
                            setEditSets((prev) =>
                              prev.map((x, i) =>
                                i === idx ? { ...x, rpe: Number(e.target.value) } : x
                              )
                            )
                          }
                          className="col-span-2 min-h-[34px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-1 text-center font-mono-num"
                        >
                          {[6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((r) => (
                            <option key={r} value={r}>
                              {formatNumber(r, profile.number_locale)}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          aria-label="حذف ست"
                          onClick={() => setEditSets((prev) => prev.filter((_, i) => i !== idx))}
                          className="col-span-1 text-rose-500 flex justify-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {isLastOfExercise && (
                        <button
                          type="button"
                          onClick={() => handleAddSetForExercise(st.exercise_id, st.name_fa)}
                          className="text-[11px] font-bold text-[var(--accent)] hover:underline inline-flex items-center gap-1 px-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>افزودن ست جدید به {st.name_fa}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Quick Add Exercise in Edit Session Modal */}
              <div className="pt-1">
                {!showAddEditEx ? (
                  <button
                    type="button"
                    onClick={() => setShowAddEditEx(true)}
                    className="w-full min-h-[40px] rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:border-[var(--accent)] flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4 text-[var(--accent)]" />
                    <span>افزودن حرکت به این جلسه</span>
                  </button>
                ) : (
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={editExSearch}
                        onChange={(e) => setEditExSearch(e.target.value)}
                        placeholder="جستجوی حرکت..."
                        className="flex-1 min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAddEditEx(false)}
                        className="min-h-[38px] px-2.5 text-xs font-bold text-slate-500"
                      >
                        بستن
                      </button>
                    </div>
                    <div className="max-h-40 overflow-y-auto divide-y divide-slate-200/60 dark:divide-slate-800">
                      {filteredModalExercises.map((ex) => (
                        <button
                          key={ex.id}
                          type="button"
                          onClick={() => handleAddExerciseToEditSession(ex)}
                          className="w-full py-2 px-2 text-right flex items-center justify-between hover:bg-white dark:hover:bg-slate-800 rounded-lg text-xs"
                        >
                          <span className="font-bold">{ex.name_fa}</span>
                          <span className="text-[11px] text-slate-500">{ex.primary_muscle}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <label className="block">
                <span className="text-xs text-slate-500">یادداشت</span>
                <input
                  type="text"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm"
                />
              </label>
            </div>

            <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-3">
              <button
                type="button"
                disabled={savingEdit}
                onClick={handleSaveEdit}
                className="flex-1 min-h-[46px] rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-sm flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>{savingEdit ? 'در حال ذخیره...' : 'ذخیره تغییرات'}</span>
              </button>
              <button
                type="button"
                onClick={() => setEditingSession(null)}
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
