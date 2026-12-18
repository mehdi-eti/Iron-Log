'use client';

import React, { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import {
  Trophy,
  Target,
  Ruler,
  Plus,
  Trash2,
  CheckCircle2,
  Camera,
  TrendingUp,
  TrendingDown,
  Minus,
  Search,
  Award,
  X,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  BarChart3,
  Activity,
} from 'lucide-react';
import type {
  BootstrapPayload,
  ExerciseTrend,
  Goal,
  GoalType,
} from '@/types/ironlog';
import {
  calculateBMI,
  calculateEpley1RM,
  convertFromKg,
  convertToKg,
  unitLabel,
} from '@/lib/fitness-math';
import { formatDate, formatNumber, getTodayISO } from '@/lib/jalali';
import { ProgressRing } from '@/components/shared/ProgressRing';
import { useToast } from '@/components/shared/ToastProvider';
import { DatePickerField } from '@/components/shared/DatePickerField';

interface ProgressViewProps {
  data: BootstrapPayload;
  onRefreshData: (nextData: BootstrapPayload) => void;
  initialExerciseId?: number | null;
}

const GOAL_TYPES: { id: GoalType; label: string; defaultUnit: string }[] = [
  { id: 'exercise_weight', label: 'افزایش وزنه حرکت', defaultUnit: 'kg' },
  { id: 'body_weight', label: 'رسیدن به وزن بدن مشخص', defaultUnit: 'kg' },
  { id: 'weekly_sessions', label: 'تعداد جلسه در هفته', defaultUnit: 'جلسه' },
  { id: 'challenge', label: 'چالش هفتگی / انگیزشی', defaultUnit: 'امتیاز' },
  { id: 'body_fat', label: 'کاهش درصد چربی', defaultUnit: '٪' },
  { id: 'volume', label: 'افزایش حجم تمرینی', defaultUnit: 'kg' },
];

function InlineSparkline({
  values,
  trend,
}: {
  values: number[];
  trend: ExerciseTrend;
}) {
  if (values.length < 2) {
    return (
      <div className="w-12 h-4 flex items-center justify-center">
        <span className="w-4 h-[2px] rounded-full bg-slate-300 dark:bg-slate-700" />
      </div>
    );
  }
  const w = 48;
  const h = 16;
  const pad = 2;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(0.01, max - min);
  const pts = values
    .map((v, idx) => {
      const x = pad + (idx / (values.length - 1)) * (w - pad * 2);
      const y = h - pad - ((v - min) / span) * (h - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const strokeClass =
    trend === 'improving'
      ? 'stroke-emerald-500'
      : trend === 'declining'
        ? 'stroke-rose-500'
        : 'stroke-amber-500';

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="shrink-0 overflow-visible" aria-hidden="true">
      <polyline
        fill="none"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={strokeClass}
        points={pts}
      />
    </svg>
  );
}

interface ChartPointInput {
  label: string;
  value: number;
  subLabel?: string;
  setsSummary?: string;
}

function MiniLineChart({
  points,
  color = 'var(--accent)',
  unitText = '',
  referenceValue = null,
  referenceLabel = '',
}: {
  points: ChartPointInput[];
  color?: string;
  unitText?: string;
  referenceValue?: number | null;
  referenceLabel?: string;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (points.length === 0) {
    return (
      <div className="h-56 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 flex items-center justify-center text-xs text-slate-400 px-4 text-center">
        هنوز جلسه‌ای برای این حرکت ثبت نشده است؛ پس از ثبت تمرین، نمودار پیشرفت اینجا رسم می‌شود.
      </div>
    );
  }

  const vals = points.map((p) => p.value);
  const allVals =
    referenceValue !== null && referenceValue > 0 ? [...vals, referenceValue] : vals;
  const rawMin = Math.min(...vals);
  const rawMax = Math.max(...allVals);
  const padVal = Math.max(2, Math.round((rawMax - rawMin) * 0.16) || Math.round(rawMax * 0.12) || 2);
  const minVal = Math.max(0, Math.floor(rawMin - padVal));
  const maxVal = Math.ceil(rawMax + padVal);
  const span = Math.max(1, maxVal - minVal);
  const midVal = Math.round(((minVal + maxVal) / 2) * 10) / 10;

  const width = 620;
  const height = 228;
  const padLeft = 46;
  const padRight = 24;
  const padTop = 28;
  const padBottom = 34;

  const coords = points.map((p, i) => {
    const x =
      points.length === 1
        ? (padLeft + (width - padRight)) / 2
        : padLeft + (i / (points.length - 1)) * (width - padLeft - padRight);
    const y =
      height -
      padBottom -
      ((p.value - minVal) / span) * (height - padTop - padBottom);
    return { x, y, ...p };
  });

  const refY =
    referenceValue !== null && referenceValue > 0
      ? height -
        padBottom -
        ((referenceValue - minVal) / span) * (height - padTop - padBottom)
      : null;

  const pathD = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const areaD =
    coords.length >= 2
      ? `${pathD} L ${coords[coords.length - 1].x.toFixed(1)} ${(height - padBottom).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(height - padBottom).toFixed(1)} Z`
      : '';

  const shouldShowXLabel = (idx: number) => {
    if (coords.length <= 7) return true;
    if (idx === 0 || idx === coords.length - 1) return true;
    const step = Math.ceil(coords.length / 5);
    return idx % step === 0;
  };

  const gridLines = [
    { val: maxVal, y: padTop },
    { val: midVal, y: (padTop + (height - padBottom)) / 2 },
    { val: minVal, y: height - padBottom },
  ];

  const activeIdx =
    hoveredIdx !== null && hoveredIdx >= 0 && hoveredIdx < coords.length
      ? hoveredIdx
      : coords.length - 1;
  const activeCoord = coords[activeIdx];
  const prevCoord = activeIdx > 0 ? coords[activeIdx - 1] : null;
  const pointDelta = prevCoord
    ? Math.round((activeCoord.value - prevCoord.value) * 10) / 10
    : null;

  return (
    <div className="space-y-2">
      <div className="w-full rounded-2xl bg-slate-50/80 dark:bg-[#0B0E14]/70 border border-slate-200/80 dark:border-slate-800/90 p-3 sm:p-4 space-y-2">
        {/* Interactive Telemetry Readout Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs pb-2 border-b border-slate-200/60 dark:border-slate-800/70">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="font-bold text-slate-900 dark:text-white">
              {hoveredIdx !== null ? 'نقطه انتخاب‌شده:' : 'آخرین ثبت:'}
            </span>
            <span className="text-slate-600 dark:text-slate-300">{activeCoord.label}</span>
            {activeCoord.subLabel && (
              <>
                <span className="text-slate-400" aria-hidden="true">·</span>
                <span className="text-slate-500 dark:text-slate-400 truncate max-w-[180px]">
                  {activeCoord.subLabel}
                </span>
              </>
            )}
            {activeCoord.setsSummary && (
              <>
                <span className="text-slate-400" aria-hidden="true">·</span>
                <span className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400" dir="ltr">
                  {activeCoord.setsSummary}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 font-mono-num tabular-nums shrink-0" dir="ltr">
            <span className="font-black text-slate-900 dark:text-white">
              {activeCoord.value}
              {unitText ? ` ${unitText}` : ''}
            </span>
            {pointDelta !== null && pointDelta !== 0 && (
              <span
                className={`text-[11px] font-bold ${
                  pointDelta > 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-500'
                }`}
              >
                ({pointDelta > 0 ? '+' : ''}
                {pointDelta})
              </span>
            )}
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-56 min-w-[340px]"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <defs>
              <linearGradient id="progressAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity="0.24" />
                <stop offset="100%" stopColor={color} stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {gridLines.map((g, idx) => (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={g.y}
                  x2={width - padRight}
                  y2={g.y}
                  stroke="currentColor"
                  strokeOpacity={idx === 2 ? '0.16' : '0.08'}
                  strokeDasharray={idx === 2 ? undefined : '4 4'}
                />
                <text
                  x={padLeft - 8}
                  y={g.y + 3}
                  textAnchor="end"
                  className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono tabular-nums"
                >
                  {g.val}
                </text>
              </g>
            ))}

            {refY !== null && refY >= padTop - 4 && refY <= height - padBottom && (
              <g>
                <line
                  x1={padLeft}
                  y1={refY}
                  x2={width - padRight}
                  y2={refY}
                  stroke={color}
                  strokeOpacity="0.45"
                  strokeWidth="1.25"
                  strokeDasharray="5 4"
                />
                {referenceLabel && (
                  <text
                    x={width - padRight}
                    y={Math.max(12, refY - 5)}
                    textAnchor="end"
                    className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono font-bold"
                  >
                    {referenceLabel}
                  </text>
                )}
              </g>
            )}

            {coords.length === 1 && (
              <line
                x1={padLeft}
                y1={coords[0].y}
                x2={width - padRight}
                y2={coords[0].y}
                stroke={color}
                strokeOpacity="0.35"
                strokeWidth="2"
                strokeDasharray="6 4"
              />
            )}

            {areaD && <path d={areaD} fill="url(#progressAreaGrad)" />}

            {coords.length >= 2 && (
              <path
                d={pathD}
                fill="none"
                stroke={color}
                strokeWidth="2.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {activeCoord && (
              <line
                x1={activeCoord.x}
                y1={padTop}
                x2={activeCoord.x}
                y2={height - padBottom}
                stroke="currentColor"
                strokeOpacity="0.14"
                strokeDasharray="3 3"
              />
            )}

            {coords.map((c, idx) => {
              const isFocused = idx === activeIdx;
              const isLatest = idx === coords.length - 1;
              return (
                <g
                  key={idx}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onClick={() => setHoveredIdx(idx)}
                >
                  <rect
                    x={c.x - 16}
                    y={padTop}
                    width="32"
                    height={height - padTop - padBottom}
                    fill="transparent"
                  />
                  {isFocused && (
                    <circle cx={c.x} cy={c.y} r="10" fill={color} fillOpacity="0.18" />
                  )}
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={isFocused ? '5.5' : isLatest ? '4.5' : '3.8'}
                    fill={color}
                    stroke="white"
                    strokeWidth="1.5"
                  />
                  {(isFocused || coords.length <= 8 || idx === 0 || isLatest) && (
                    <text
                      x={c.x}
                      y={Math.max(14, c.y - 11)}
                      textAnchor="middle"
                      className={`text-[10px] font-mono font-bold tabular-nums ${
                        isFocused
                          ? 'fill-slate-900 dark:fill-white'
                          : 'fill-slate-500 dark:fill-slate-400'
                      }`}
                    >
                      {c.value}
                      {unitText && isFocused ? ` ${unitText}` : ''}
                    </text>
                  )}
                  {shouldShowXLabel(idx) && (
                    <text
                      x={c.x}
                      y={height - 10}
                      textAnchor="middle"
                      className={`text-[9px] ${
                        isFocused
                          ? 'fill-slate-700 dark:fill-slate-200 font-bold'
                          : 'fill-slate-400 dark:fill-slate-500'
                      }`}
                    >
                      {c.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {points.length === 1 && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
          این اولین جلسه ثبت‌شده برای این حرکت است؛ با ثبت جلسه بعدی، خط روند و میزان پیشرفت نمایش داده می‌شود.
        </p>
      )}
    </div>
  );
}

export function ProgressView({ data, onRefreshData, initialExerciseId }: ProgressViewProps) {
  const { showToast, confirmAction } = useToast();
  const { profile, exercises, sessions, personalRecords, goals, measurements, analytics } = data;

  const [subTab, setSubTab] = useState<'charts' | 'goals' | 'body'>('charts');
  const [selectedExId, setSelectedExId] = useState<number>(
    initialExerciseId ??
      analytics.exercise_progressions[0]?.exercise_id ??
      personalRecords[0]?.exercise_id ??
      exercises[0]?.id ??
      1
  );
  const [chartMetric, setChartMetric] = useState<'weight' | 'e1rm' | 'volume'>('weight');
  const [trendFilter, setTrendFilter] = useState<'all' | ExerciseTrend>('all');
  const [progSearch, setProgSearch] = useState('');
  const [progMuscle, setProgMuscle] = useState<string>('همه');
  const [progSort, setProgSort] = useState<'recent' | 'delta' | 'attention' | 'weight' | 'sessions'>('recent');
  const [prSearch, setPrSearch] = useState('');
  const detailPanelRef = useRef<HTMLElement>(null);

  const handleSelectExercise = (exId: number, forceScroll = false) => {
    setSelectedExId(exId);
    if (
      typeof window !== 'undefined' &&
      (forceScroll || window.innerWidth < 1024)
    ) {
      detailPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Goal form modal
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalType, setGoalType] = useState<GoalType>('exercise_weight');
  const [goalExId, setGoalExId] = useState<number>(exercises[0]?.id ?? 1);
  const [goalCurrent, setGoalCurrent] = useState('60');
  const [goalTarget, setGoalTarget] = useState('80');
  const [goalUnit, setGoalUnit] = useState('kg');
  const [goalDeadline, setGoalDeadline] = useState('');
  const [savingGoal, setSavingGoal] = useState(false);

  // Body measurement form modal
  const [showBodyModal, setShowBodyModal] = useState(false);
  const [mDate, setMDate] = useState(getTodayISO());
  const [mWeight, setMWeight] = useState(String(profile.weight_kg || 78));
  const [mBodyFat, setMBodyFat] = useState('');
  const [mChest, setMChest] = useState('');
  const [mArm, setMArm] = useState('');
  const [mWaist, setMWaist] = useState('');
  const [mThigh, setMThigh] = useState('');
  const [mCalf, setMCalf] = useState('');
  const [mNeck, setMNeck] = useState('');
  const [mPhoto, setMPhoto] = useState<string | null>(null);
  const [mNotes, setMNotes] = useState('');
  const [savingBody, setSavingBody] = useState(false);

  const progressions = useMemo(
    () => analytics.exercise_progressions ?? [],
    [analytics.exercise_progressions]
  );

  const trainedMuscles = useMemo(() => {
    const set = new Set(progressions.map((p) => p.primary_muscle));
    return ['همه', ...Array.from(set)];
  }, [progressions]);

  const trendCounts = useMemo(() => {
    let improving = 0;
    let plateau = 0;
    let declining = 0;
    for (const p of progressions) {
      if (p.trend === 'improving') improving++;
      else if (p.trend === 'plateau') plateau++;
      else if (p.trend === 'declining') declining++;
    }
    return { all: progressions.length, improving, plateau, declining };
  }, [progressions]);

  const filteredProgressions = useMemo(() => {
    const q = progSearch.trim().toLowerCase();
    const list = progressions.filter((p) => {
      if (trendFilter !== 'all' && p.trend !== trendFilter) return false;
      if (progMuscle !== 'همه' && p.primary_muscle !== progMuscle) return false;
      if (!q) return true;
      return (
        p.exercise_name_fa.toLowerCase().includes(q) ||
        p.exercise_name_en.toLowerCase().includes(q) ||
        p.primary_muscle.toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    if (progSort === 'delta') {
      sorted.sort((a, b) => b.weight_delta_kg - a.weight_delta_kg);
    } else if (progSort === 'attention') {
      const rank = (t: ExerciseTrend) =>
        t === 'declining' ? 0 : t === 'plateau' ? 1 : t === 'improving' ? 2 : 3;
      sorted.sort((a, b) => rank(a.trend) - rank(b.trend) || a.weight_delta_kg - b.weight_delta_kg);
    } else if (progSort === 'weight') {
      sorted.sort((a, b) => b.latest_max_weight_kg - a.latest_max_weight_kg);
    } else if (progSort === 'sessions') {
      sorted.sort((a, b) => b.sessions_count - a.sessions_count);
    } else {
      sorted.sort((a, b) => b.latest_date.localeCompare(a.latest_date));
    }
    return sorted;
  }, [progressions, trendFilter, progMuscle, progSearch, progSort]);

  const untrainedSearchMatches = useMemo(() => {
    const q = progSearch.trim().toLowerCase();
    if (!q) return [];
    const loggedIds = new Set(progressions.map((p) => p.exercise_id));
    return exercises
      .filter((e) => {
        if (loggedIds.has(e.id)) return false;
        if (progMuscle !== 'همه' && e.primary_muscle !== progMuscle) return false;
        return (
          e.name_fa.toLowerCase().includes(q) ||
          e.name_en.toLowerCase().includes(q) ||
          e.primary_muscle.toLowerCase().includes(q)
        );
      })
      .slice(0, 6);
  }, [progSearch, progressions, exercises, progMuscle]);

  const filteredPRs = useMemo(() => {
    const q = prSearch.trim().toLowerCase();
    if (!q) return personalRecords;
    return personalRecords.filter(
      (pr) =>
        pr.exercise_name_fa.toLowerCase().includes(q) ||
        pr.exercise_name_en.toLowerCase().includes(q) ||
        pr.primary_muscle.toLowerCase().includes(q)
    );
  }, [personalRecords, prSearch]);

  const selectedProgression = useMemo(
    () => progressions.find((p) => p.exercise_id === selectedExId) ?? null,
    [progressions, selectedExId]
  );

  const selectedExerciseMeta = useMemo(
    () => exercises.find((e) => e.id === selectedExId) ?? null,
    [exercises, selectedExId]
  );

  const exerciseSeries = useMemo<ChartPointInput[]>(() => {
    const pts: ChartPointInput[] = [];
    const chronological = [...sessions].reverse();
    for (const s of chronological) {
      const sets = s.sets.filter(
        (st) => st.exercise_id === selectedExId && st.set_type !== 'warmup' && st.reps > 0
      );
      if (sets.length === 0) continue;
      let val = 0;
      if (chartMetric === 'weight') {
        val = convertFromKg(Math.max(...sets.map((st) => st.weight_kg)), profile.unit);
      } else if (chartMetric === 'e1rm') {
        val = convertFromKg(
          Math.max(...sets.map((st) => calculateEpley1RM(st.weight_kg, st.reps))),
          profile.unit
        );
      } else {
        val = convertFromKg(
          sets.reduce((acc, st) => acc + st.weight_kg * st.reps, 0),
          profile.unit
        );
      }
      const setsSummary = sets
        .slice(0, 4)
        .map((st) => `${convertFromKg(st.weight_kg, profile.unit)}×${st.reps}`)
        .join(' · ');
      pts.push({
        label: formatDate(s.session_date, profile.calendar_type, profile.number_locale, 'short'),
        value: Math.round(val * 10) / 10,
        subLabel: s.day_name,
        setsSummary: sets.length > 4 ? `${setsSummary}…` : setsSummary,
      });
    }
    return pts.slice(-14);
  }, [sessions, selectedExId, chartMetric, profile]);

  const weightTrendPoints = useMemo(() => {
    return [...measurements]
      .filter((m) => m.weight_kg !== null)
      .reverse()
      .slice(-12)
      .map((m) => ({
        label: formatDate(m.recorded_at, profile.calendar_type, profile.number_locale, 'short'),
        value: convertFromKg(m.weight_kg!, profile.unit),
      }));
  }, [measurements, profile]);

  const latestWeightKg = measurements.find((m) => m.weight_kg)?.weight_kg ?? profile.weight_kg;
  const bmiInfo = calculateBMI(latestWeightKg, profile.height_cm);

  const computeAutoGoalCurrent = (t: GoalType, exId: number): string => {
    if (t === 'exercise_weight') {
      const pr = personalRecords.find((p) => p.exercise_id === exId);
      return pr ? String(convertFromKg(pr.max_weight_kg, profile.unit)) : '0';
    }
    if (t === 'weekly_sessions') return String(analytics.sessions_this_week);
    if (t === 'volume') return String(Math.round(convertFromKg(analytics.weekly_volume_kg, profile.unit)));
    if (t === 'body_weight') return String(convertFromKg(latestWeightKg, profile.unit));
    if (t === 'body_fat') {
      const latestBf = measurements.find((m) => m.body_fat_pct !== null)?.body_fat_pct;
      return latestBf ? String(latestBf) : '20';
    }
    return '0';
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 480;
        const scale = Math.min(1, maxW / img.width);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        setMPhoto(canvas.toDataURL('image/jpeg', 0.65));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) {
      showToast('عنوان هدف را وارد کنید.', 'warning');
      return;
    }
    setSavingGoal(true);
    try {
      const res = await fetch('/api/goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: goalTitle.trim(),
          goal_type: goalType,
          exercise_id: goalType === 'exercise_weight' ? goalExId : null,
          current_value: Number(goalCurrent) || 0,
          target_value: Number(goalTarget) || 1,
          unit: goalUnit,
          deadline: goalDeadline || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onRefreshData(json);
      setShowGoalModal(false);
      setGoalTitle('');
      showToast('هدف جدید ثبت شد!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ثبت هدف', 'error');
    } finally {
      setSavingGoal(false);
    }
  };

  const handleIncrementGoal = async (g: Goal, delta: number) => {
    try {
      const res = await fetch(`/api/goals/${g.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          current_value: Math.max(0, Math.round((g.current_value + delta) * 10) / 10),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onRefreshData(json);
      showToast('پیشرفت هدف به‌روز شد.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا', 'error');
    }
  };

  const handleDeleteGoal = async (g: Goal) => {
    const ok = await confirmAction({
      title: 'حذف هدف',
      message: `هدف «${g.title}» حذف شود؟`,
      confirmLabel: 'حذف',
      destructive: true,
    });
    if (!ok) return;
    const res = await fetch(`/api/goals/${g.id}`, { method: 'DELETE' });
    const json = await res.json();
    if (res.ok) {
      onRefreshData(json);
      showToast('هدف حذف شد.', 'info');
    }
  };

  const handleSaveMeasurement = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBody(true);
    try {
      const weightKgVal =
        mWeight !== ''
          ? profile.unit === 'kg'
            ? Number(mWeight)
            : convertToKg(Number(mWeight), 'lb')
          : null;

      const res = await fetch('/api/measurements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recorded_at: mDate,
          weight_kg: weightKgVal,
          body_fat_pct: mBodyFat !== '' ? Number(mBodyFat) : null,
          chest_cm: mChest !== '' ? Number(mChest) : null,
          arm_cm: mArm !== '' ? Number(mArm) : null,
          waist_cm: mWaist !== '' ? Number(mWaist) : null,
          thigh_cm: mThigh !== '' ? Number(mThigh) : null,
          calf_cm: mCalf !== '' ? Number(mCalf) : null,
          neck_cm: mNeck !== '' ? Number(mNeck) : null,
          photo_data: mPhoto,
          notes: mNotes,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onRefreshData(json);
      setShowBodyModal(false);
      setMPhoto(null);
      setMNotes('');
      showToast('اندازه‌گیری بدن ثبت شد.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ثبت', 'error');
    } finally {
      setSavingBody(false);
    }
  };

  const handleDeleteMeasurement = async (id: number) => {
    const ok = await confirmAction({
      title: 'حذف رکورد بدن',
      message: 'این اندازه‌گیری حذف شود؟',
      confirmLabel: 'حذف',
      destructive: true,
    });
    if (!ok) return;
    const res = await fetch(`/api/measurements/${id}`, { method: 'DELETE' });
    const json = await res.json();
    if (res.ok) {
      onRefreshData(json);
      showToast('اندازه‌گیری حذف شد.', 'info');
    }
  };

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">
            پیشرفت، رکوردها و بدن
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            تحلیل نموداری هر حرکت، رکوردهای شخصی، اهداف انگیزشی و تغییرات سایز بدن
          </p>
        </div>

        <div className="grid grid-cols-3 p-1 rounded-2xl bg-white dark:bg-[#131720] border border-slate-200 dark:border-slate-800 shrink-0">
          <button
            type="button"
            onClick={() => setSubTab('charts')}
            className={`min-h-[40px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
              subTab === 'charts' ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-slate-500'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>نمودار و PR</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('goals')}
            className={`min-h-[40px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
              subTab === 'goals' ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-slate-500'
            }`}
          >
            <Target className="w-3.5 h-3.5" />
            <span>اهداف</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('body')}
            className={`min-h-[40px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
              subTab === 'body' ? 'bg-[var(--accent)] text-[var(--accent-fg)]' : 'text-slate-500'
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
            <span>اندازه بدن</span>
          </button>
        </div>
      </div>

      {/* Sub-tab 1: Per-Exercise Progression Tracker & PRs */}
      {subTab === 'charts' && (
        <div className="space-y-5">
          {/* Macro Portfolio Overview Strip */}
          {(() => {
            const multiSessionCount =
              trendCounts.improving + trendCounts.plateau + trendCounts.declining;
            const improvingRate =
              multiSessionCount > 0
                ? Math.round((trendCounts.improving / multiSessionCount) * 100)
                : null;
            const weeklyVolDisplay = Math.round(
              convertFromKg(analytics.weekly_volume_kg, profile.unit)
            );
            return (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#131720] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-slate-100 dark:divide-slate-800/80">
                <div className="p-4 flex flex-col justify-between gap-1">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    حرکات پایش‌شده
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-black font-mono-num tabular-nums text-slate-900 dark:text-white">
                      {formatNumber(progressions.length, profile.number_locale)}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {formatNumber(trendCounts.improving, profile.number_locale)} رشد ·{' '}
                      {formatNumber(trendCounts.declining, profile.number_locale)} افت
                    </span>
                  </div>
                </div>

                <div className="p-4 flex flex-col justify-between gap-1">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    نرخ پیشرفت چندجلسه‌ای
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-black font-mono-num tabular-nums text-emerald-600 dark:text-emerald-400">
                      {improvingRate !== null
                        ? `${formatNumber(improvingRate, profile.number_locale)}٪`
                        : '—'}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {multiSessionCount > 0
                        ? `از ${formatNumber(multiSessionCount, profile.number_locale)} حرکت مقایسه‌پذیر`
                        : 'نیازمند حداقل ۲ جلسه'}
                    </span>
                  </div>
                </div>

                <div className="p-4 flex flex-col justify-between gap-1">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    حجم تمرین این هفته
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-black font-mono-num tabular-nums text-slate-900 dark:text-white">
                      {formatNumber(weeklyVolDisplay, profile.number_locale)}{' '}
                      <span className="text-xs font-bold text-slate-500">
                        {unitLabel(profile.unit)}
                      </span>
                    </span>
                    {analytics.volume_change_pct !== 0 && (
                      <span
                        className={`text-[11px] font-mono-num font-bold ${
                          analytics.volume_change_pct > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-500'
                        }`}
                      >
                        {analytics.volume_change_pct > 0 ? '+' : ''}
                        {formatNumber(analytics.volume_change_pct, profile.number_locale)}٪
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-4 flex flex-col justify-between gap-1">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    رکوردها و جلسات کل
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-black font-mono-num tabular-nums text-[var(--accent)]">
                      {formatNumber(personalRecords.length, profile.number_locale)} PR
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      در {formatNumber(analytics.total_sessions, profile.number_locale)} جلسه
                    </span>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Master-Detail Exercise Monitor + Deep-Dive Analytics */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Master Navigator (Sticky on Desktop) */}
            <aside className="lg:col-span-5 lg:sticky lg:top-5 rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#131720] overflow-hidden">
              <div className="p-4 space-y-3 border-b border-slate-100 dark:border-slate-800/80">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    <h2 className="text-sm font-black text-slate-900 dark:text-white">
                      مرکز پایش حرکات
                    </h2>
                  </div>

                  {(progSearch || trendFilter !== 'all' || progMuscle !== 'همه') && (
                    <button
                      type="button"
                      onClick={() => {
                        setProgSearch('');
                        setTrendFilter('all');
                        setProgMuscle('همه');
                      }}
                      className="text-[11px] font-bold text-[var(--accent)] hover:underline whitespace-nowrap shrink-0"
                    >
                      بازنشانی فیلتر
                    </button>
                  )}
                </div>

                {/* Search + Sort Row */}
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 min-w-0">
                    <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <input
                      type="text"
                      value={progSearch}
                      onChange={(e) => setProgSearch(e.target.value)}
                      placeholder="جستجوی حرکت یا عضله..."
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 pr-9 pl-8 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--accent)] transition-colors"
                    />
                    {progSearch && (
                      <button
                        type="button"
                        aria-label="پاک کردن جستجو"
                        onClick={() => setProgSearch('')}
                        className="absolute left-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <select
                    aria-label="مرتب‌سازی حرکات"
                    value={progSort}
                    onChange={(e) =>
                      setProgSort(
                        e.target.value as 'recent' | 'delta' | 'attention' | 'weight' | 'sessions'
                      )
                    }
                    className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 px-2.5 text-[11px] font-bold text-slate-700 dark:text-slate-200 shrink-0 focus:outline-none focus:border-[var(--accent)]"
                  >
                    <option value="recent">جدیدترین</option>
                    <option value="delta">بیشترین رشد</option>
                    <option value="attention">نیاز به توجه</option>
                    <option value="weight">سنگین‌ترین</option>
                    <option value="sessions">پرتکرارترین</option>
                  </select>
                </div>

                {/* Segmented Trend Filter */}
                <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900/90">
                  {(
                    [
                      { id: 'all', label: 'همه', count: trendCounts.all },
                      { id: 'improving', label: 'رشد ↑', count: trendCounts.improving },
                      { id: 'plateau', label: 'ثابت', count: trendCounts.plateau },
                      { id: 'declining', label: 'افت ↓', count: trendCounts.declining },
                    ] as const
                  ).map((f) => {
                    const active = trendFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setTrendFilter(f.id)}
                        className={`min-h-[34px] px-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors flex items-center justify-center gap-1 ${
                          active
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        <span>{f.label}</span>
                        <span className="font-mono-num text-[10px] opacity-75">
                          {formatNumber(f.count, profile.number_locale)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Quick Muscle Filter Scroller */}
                {trainedMuscles.length > 2 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {trainedMuscles.map((m) => {
                      const active = progMuscle === m;
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setProgMuscle(m)}
                          className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                            active
                              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                              : 'bg-slate-100 dark:bg-slate-900/70 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                          }`}
                        >
                          {m}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Scannable Exercise Rows */}
              {filteredProgressions.length === 0 && untrainedSearchMatches.length === 0 ? (
                <div className="py-12 px-5 text-center space-y-2">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {progressions.length === 0
                      ? 'هنوز تمرینی ثبت نشده است. بعد از ثبت اولین جلسه، لیست حرکات و نمودارها اینجا ظاهر می‌شود.'
                      : 'حرکتی با این فیلتر یا عبارت پیدا نشد.'}
                  </p>
                  {progressions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setProgSearch('');
                        setTrendFilter('all');
                        setProgMuscle('همه');
                      }}
                      className="text-xs font-bold text-[var(--accent)] hover:underline"
                    >
                      نمایش همه حرکات
                    </button>
                  )}
                </div>
              ) : (
                <div className="max-h-[540px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
                  {filteredProgressions.map((ep) => {
                    const isSelected = ep.exercise_id === selectedExId;
                    const latestDisplay = convertFromKg(ep.latest_max_weight_kg, profile.unit);
                    const prevDisplay =
                      ep.prev_max_weight_kg !== null
                        ? convertFromKg(ep.prev_max_weight_kg, profile.unit)
                        : null;
                    const deltaDisplay = convertFromKg(Math.abs(ep.weight_delta_kg), profile.unit);
                    const sparkValues = ep.history_points.map((hp) =>
                      convertFromKg(hp.max_weight_kg, profile.unit)
                    );

                    const trendColor =
                      ep.trend === 'improving'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : ep.trend === 'declining'
                          ? 'text-rose-500'
                          : ep.trend === 'plateau'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-slate-400';

                    const TrendIcon =
                      ep.trend === 'improving'
                        ? ArrowUpRight
                        : ep.trend === 'declining'
                          ? ArrowDownRight
                          : ep.trend === 'plateau'
                            ? Minus
                            : TrendingUp;

                    const trendLabelText =
                      ep.trend === 'new'
                        ? 'ثبت اول'
                        : ep.weight_delta_kg > 0
                          ? `+${formatNumber(deltaDisplay, profile.number_locale)}`
                          : ep.weight_delta_kg < 0
                            ? `-${formatNumber(deltaDisplay, profile.number_locale)}`
                            : ep.trend === 'improving'
                              ? 'رشد'
                              : 'ثابت';

                    return (
                      <button
                        key={ep.exercise_id}
                        type="button"
                        onClick={() => handleSelectExercise(ep.exercise_id)}
                        className={`relative w-full text-right px-4 py-3.5 transition-colors flex flex-col gap-2 ${
                          isSelected
                            ? 'bg-[var(--accent-soft)]'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-900/50'
                        }`}
                      >
                        {isSelected && (
                          <span
                            aria-hidden="true"
                            className="absolute right-0 top-2.5 bottom-2.5 w-[3px] rounded-l-full bg-[var(--accent)]"
                          />
                        )}
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-sm font-extrabold truncate ${
                              isSelected
                                ? 'text-slate-950 dark:text-white'
                                : 'text-slate-800 dark:text-slate-100'
                            }`}
                          >
                            {ep.exercise_name_fa}
                          </span>
                          <span
                            className={`inline-flex items-center gap-0.5 text-[11px] font-mono-num font-bold whitespace-nowrap shrink-0 ${trendColor}`}
                          >
                            <TrendIcon className="w-3.5 h-3.5" />
                            <span>{trendLabelText}</span>
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3 text-[11px]">
                          <span className="text-slate-500 dark:text-slate-400 truncate">
                            {ep.primary_muscle}
                            <span aria-hidden="true"> · </span>
                            {formatNumber(ep.sessions_count, profile.number_locale)} جلسه
                            <span aria-hidden="true"> · </span>
                            {formatDate(
                              ep.latest_date,
                              profile.calendar_type,
                              profile.number_locale,
                              'short'
                            )}
                          </span>

                          <div className="flex items-center gap-2.5 shrink-0">
                            <InlineSparkline values={sparkValues} trend={ep.trend} />
                            <div className="text-left font-mono-num tabular-nums" dir="ltr">
                              <span className="font-bold text-slate-800 dark:text-slate-200">
                                {formatNumber(latestDisplay, profile.number_locale)}×
                                {formatNumber(ep.latest_reps_at_max, profile.number_locale)}
                              </span>{' '}
                              <span className="text-[10px] text-slate-400">
                                {unitLabel(profile.unit)}
                              </span>
                              {prevDisplay !== null && (
                                <span className="hidden sm:inline text-[10px] text-slate-400 mr-1.5">
                                  ({formatNumber(prevDisplay, profile.number_locale)})
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}

                  {untrainedSearchMatches.length > 0 && (
                    <div className="bg-slate-50/70 dark:bg-slate-900/40">
                      <div className="px-4 py-2 text-[11px] font-bold text-slate-400">
                        سایر حرکات بانک (هنوز ثبت نشده)
                      </div>
                      {untrainedSearchMatches.map((ex) => (
                        <button
                          key={ex.id}
                          type="button"
                          onClick={() => handleSelectExercise(ex.id)}
                          className={`w-full text-right px-4 py-2.5 border-t border-slate-100 dark:border-slate-800/70 flex items-center justify-between gap-2 text-xs transition-colors ${
                            ex.id === selectedExId
                              ? 'bg-[var(--accent-soft)] font-bold'
                              : 'hover:bg-slate-100/60 dark:hover:bg-slate-800/40'
                          }`}
                        >
                          <span className="truncate text-slate-700 dark:text-slate-200">
                            {ex.name_fa}
                          </span>
                          <span className="text-[11px] text-slate-400 shrink-0">
                            {ex.primary_muscle} · بدون ثبت
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </aside>

            {/* Focused Deep-Dive Analytics Panel */}
            <section
              ref={detailPanelRef}
              className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#131720] p-5 space-y-5 scroll-mt-5"
            >
              {/* Exercise Header & Controls */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      {selectedExerciseMeta?.primary_muscle ??
                        selectedProgression?.primary_muscle ??
                        'حرکت'}
                    </span>
                    {selectedProgression && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          {formatNumber(
                            selectedProgression.sessions_count,
                            profile.number_locale
                          )}{' '}
                          جلسه ثبت‌شده
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          آخرین تمرین:{' '}
                          {formatDate(
                            selectedProgression.latest_date,
                            profile.calendar_type,
                            profile.number_locale
                          )}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                      {selectedExerciseMeta?.name_fa ??
                        selectedProgression?.exercise_name_fa ??
                        'انتخاب حرکت'}
                    </h2>
                    {selectedExerciseMeta?.name_en && (
                      <span className="text-xs font-mono text-slate-400 dark:text-slate-500">
                        {selectedExerciseMeta.name_en}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    aria-label="پرش سریع به حرکت"
                    value={selectedExId}
                    onChange={(e) => setSelectedExId(Number(e.target.value))}
                    className="min-h-[38px] max-w-[200px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-2.5 text-xs font-bold text-slate-700 dark:text-slate-200"
                  >
                    {exercises.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.name_fa}
                      </option>
                    ))}
                  </select>

                  <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900">
                    {(
                      [
                        { id: 'weight', label: 'وزنه' },
                        { id: 'e1rm', label: '1RM' },
                        { id: 'volume', label: 'حجم' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setChartMetric(m.id)}
                        className={`min-h-[30px] px-3 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                          chartMetric === m.id
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Trend Coaching Reason */}
              {selectedProgression ? (
                <div className="px-3.5 py-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-xs text-slate-600 dark:text-slate-300 flex items-center justify-between gap-3">
                  <span>
                    تحلیل روند:{' '}
                    <strong className="text-slate-900 dark:text-white">
                      {selectedProgression.trend_reason_fa}
                    </strong>
                  </span>
                  <span
                    className={`font-bold whitespace-nowrap shrink-0 ${
                      selectedProgression.trend === 'improving'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : selectedProgression.trend === 'declining'
                          ? 'text-rose-500'
                          : selectedProgression.trend === 'plateau'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-slate-500'
                    }`}
                  >
                    {selectedProgression.trend === 'improving'
                      ? 'مسیر صعودی ↑'
                      : selectedProgression.trend === 'declining'
                        ? 'کاهش عملکرد ↓'
                        : selectedProgression.trend === 'plateau'
                          ? 'ثبات وزنه —'
                          : 'شروع ثبت'}
                  </span>
                </div>
              ) : selectedExerciseMeta ? (
                <div className="px-3.5 py-2.5 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-400">
                  هنوز جلسه‌ای برای «{selectedExerciseMeta.name_fa}» ثبت نشده است.
                </div>
              ) : null}

              {/* Unified 4-Cell Tabular KPI Strip */}
              {selectedProgression &&
                (() => {
                  const firstPt = selectedProgression.history_points[0];
                  const firstDisplay = firstPt
                    ? convertFromKg(firstPt.max_weight_kg, profile.unit)
                    : null;
                  const latestDisplay = convertFromKg(
                    selectedProgression.latest_max_weight_kg,
                    profile.unit
                  );
                  const overallDeltaKg = firstPt
                    ? Math.round(
                        (selectedProgression.latest_max_weight_kg - firstPt.max_weight_kg) * 10
                      ) / 10
                    : 0;
                  const overallPct =
                    firstPt && firstPt.max_weight_kg > 0
                      ? Math.round((overallDeltaKg / firstPt.max_weight_kg) * 100)
                      : 0;

                  return (
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 grid grid-cols-2 xl:grid-cols-4 divide-y xl:divide-y-0 xl:divide-x xl:divide-x-reverse divide-slate-200/80 dark:divide-slate-800">
                      <div className="p-3.5">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          آخرین جلسه
                        </div>
                        <div
                          className="text-base font-black font-mono-num tabular-nums mt-0.5 text-slate-900 dark:text-white"
                          dir="ltr"
                        >
                          {formatNumber(latestDisplay, profile.number_locale)} ×{' '}
                          {formatNumber(
                            selectedProgression.latest_reps_at_max,
                            profile.number_locale
                          )}{' '}
                          <span className="text-xs font-semibold text-slate-400">
                            {unitLabel(profile.unit)}
                          </span>
                        </div>
                      </div>

                      <div className="p-3.5">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          رکورد شخصی (PR)
                        </div>
                        <div className="text-base font-black font-mono-num tabular-nums text-[var(--accent)] mt-0.5">
                          {formatNumber(
                            convertFromKg(selectedProgression.pr_max_weight_kg, profile.unit),
                            profile.number_locale
                          )}{' '}
                          {unitLabel(profile.unit)}
                        </div>
                      </div>

                      <div className="p-3.5">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          تغییر نسبت به قبل
                        </div>
                        <div
                          className={`text-base font-black font-mono-num tabular-nums mt-0.5 ${
                            selectedProgression.weight_delta_kg > 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : selectedProgression.weight_delta_kg < 0
                                ? 'text-rose-500'
                                : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {selectedProgression.prev_max_weight_kg === null
                            ? 'اولین ثبت'
                            : selectedProgression.weight_delta_kg === 0
                              ? 'ثابت (۰)'
                              : `${selectedProgression.weight_delta_kg > 0 ? '+' : '-'}${formatNumber(
                                  convertFromKg(
                                    Math.abs(selectedProgression.weight_delta_kg),
                                    profile.unit
                                  ),
                                  profile.number_locale
                                )} ${unitLabel(profile.unit)}`}
                        </div>
                      </div>

                      <div className="p-3.5">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          روند از اولین ثبت
                        </div>
                        <div className="text-base font-black font-mono-num tabular-nums mt-0.5 text-slate-900 dark:text-white">
                          {selectedProgression.sessions_count < 2 || firstDisplay === null ? (
                            <span className="text-xs font-bold text-slate-400">
                              {formatNumber(
                                selectedProgression.sessions_count,
                                profile.number_locale
                              )}{' '}
                              جلسه
                            </span>
                          ) : (
                            <span
                              className={
                                overallDeltaKg > 0
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : overallDeltaKg < 0
                                    ? 'text-rose-500'
                                    : ''
                              }
                            >
                              {formatNumber(firstDisplay, profile.number_locale)} ←{' '}
                              {formatNumber(latestDisplay, profile.number_locale)}
                              {overallPct !== 0 && (
                                <span className="text-[11px] mr-1">
                                  ({overallPct > 0 ? '+' : ''}
                                  {formatNumber(overallPct, profile.number_locale)}٪)
                                </span>
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()}

              {/* Interactive Progression Area Chart with PR Line */}
              <MiniLineChart
                key={`${selectedExId}-${chartMetric}`}
                points={exerciseSeries}
                unitText={unitLabel(profile.unit)}
                referenceValue={
                  selectedProgression && chartMetric === 'weight'
                    ? convertFromKg(selectedProgression.pr_max_weight_kg, profile.unit)
                    : selectedProgression && chartMetric === 'e1rm'
                      ? Math.round(
                          convertFromKg(selectedProgression.pr_best_e1rm_kg, profile.unit) * 10
                        ) / 10
                      : null
                }
                referenceLabel={
                  selectedProgression && chartMetric === 'weight'
                    ? `PR: ${convertFromKg(selectedProgression.pr_max_weight_kg, profile.unit)} ${unitLabel(profile.unit)}`
                    : selectedProgression && chartMetric === 'e1rm'
                      ? `PR 1RM: ${Math.round(convertFromKg(selectedProgression.pr_best_e1rm_kg, profile.unit) * 10) / 10}`
                      : ''
                }
              />

              {/* Session-by-Session Progression Ledger */}
              {selectedProgression && selectedProgression.history_points.length > 0 && (
                <div className="pt-2 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-slate-800 dark:text-slate-200">
                      جدول جلسه‌به‌جلسه «{selectedProgression.exercise_name_fa}»
                    </span>
                    <span className="text-slate-400 font-mono-num">
                      {formatNumber(
                        selectedProgression.history_points.length,
                        profile.number_locale
                      )}{' '}
                      جلسه
                    </span>
                  </div>

                  {/* Desktop/Tablet Structured Table */}
                  <div className="hidden sm:block overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-right text-xs">
                      <thead className="bg-slate-50 dark:bg-slate-900/80 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                        <tr>
                          <th className="py-2.5 px-3 font-semibold">تاریخ و برنامه</th>
                          <th className="py-2.5 px-3 font-semibold">ست‌های ثبت‌شده</th>
                          <th className="py-2.5 px-3 font-semibold text-left">بیشترین وزنه</th>
                          <th className="py-2.5 px-3 font-semibold text-left">1RM</th>
                          <th className="py-2.5 px-3 font-semibold text-left">تغییر</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                        {[...selectedProgression.history_points]
                          .reverse()
                          .map((pt, idx, arr) => {
                            const prevPt = arr[idx + 1];
                            const deltaKg = prevPt
                              ? Math.round((pt.max_weight_kg - prevPt.max_weight_kg) * 10) / 10
                              : null;
                            const deltaDisp =
                              deltaKg !== null
                                ? convertFromKg(Math.abs(deltaKg), profile.unit)
                                : null;
                            const isPrSession =
                              Math.abs(pt.max_weight_kg - selectedProgression.pr_max_weight_kg) <
                              0.05;

                            return (
                              <tr
                                key={pt.session_id}
                                className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-colors"
                              >
                                <td className="py-2.5 px-3 whitespace-nowrap">
                                  <div className="font-bold text-slate-900 dark:text-white">
                                    {formatDate(
                                      pt.session_date,
                                      profile.calendar_type,
                                      profile.number_locale
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[160px]">
                                    {pt.day_name}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3">
                                  <div
                                    className="flex flex-wrap items-center gap-1.5 font-mono-num tabular-nums text-[11px] text-slate-700 dark:text-slate-300"
                                    dir="ltr"
                                  >
                                    {pt.sets_summary.map((s, si) => (
                                      <span key={si}>
                                        {si > 0 && (
                                          <span className="text-slate-400 mr-1.5">·</span>
                                        )}
                                        {formatNumber(
                                          convertFromKg(s.weight_kg, profile.unit),
                                          profile.number_locale
                                        )}
                                        ×{formatNumber(s.reps, profile.number_locale)}
                                      </span>
                                    ))}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3 text-left font-mono-num tabular-nums font-black text-slate-900 dark:text-white whitespace-nowrap">
                                  <span className="inline-flex items-center gap-1">
                                    {isPrSession && (
                                      <Trophy className="w-3.5 h-3.5 text-[var(--accent)]" />
                                    )}
                                    <span>
                                      {formatNumber(
                                        convertFromKg(pt.max_weight_kg, profile.unit),
                                        profile.number_locale
                                      )}{' '}
                                      {unitLabel(profile.unit)}
                                    </span>
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-left font-mono-num tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                  {formatNumber(
                                    convertFromKg(pt.best_e1rm_kg, profile.unit),
                                    profile.number_locale
                                  )}
                                </td>
                                <td className="py-2.5 px-3 text-left font-mono-num tabular-nums whitespace-nowrap">
                                  {deltaKg !== null && deltaDisp !== null ? (
                                    <span
                                      className={`font-bold ${
                                        deltaKg > 0
                                          ? 'text-emerald-600 dark:text-emerald-400'
                                          : deltaKg < 0
                                            ? 'text-rose-500'
                                            : 'text-slate-400'
                                      }`}
                                    >
                                      {deltaKg > 0
                                        ? `+${formatNumber(deltaDisp, profile.number_locale)} ↑`
                                        : deltaKg < 0
                                          ? `-${formatNumber(deltaDisp, profile.number_locale)} ↓`
                                          : 'ثابت —'}
                                    </span>
                                  ) : (
                                    <span className="text-slate-400">ثبت اول</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Compact Hairline Rows */}
                  <div className="sm:hidden rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/70">
                    {[...selectedProgression.history_points].reverse().map((pt, idx, arr) => {
                      const prevPt = arr[idx + 1];
                      const deltaKg = prevPt
                        ? Math.round((pt.max_weight_kg - prevPt.max_weight_kg) * 10) / 10
                        : null;
                      const deltaDisp =
                        deltaKg !== null ? convertFromKg(Math.abs(deltaKg), profile.unit) : null;
                      return (
                        <div key={pt.session_id} className="p-3 space-y-1.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900 dark:text-white">
                              {formatDate(
                                pt.session_date,
                                profile.calendar_type,
                                profile.number_locale
                              )}
                              <span className="text-slate-400 font-normal"> · {pt.day_name}</span>
                            </span>
                            <span className="font-mono-num font-black text-slate-900 dark:text-white">
                              {formatNumber(
                                convertFromKg(pt.max_weight_kg, profile.unit),
                                profile.number_locale
                              )}{' '}
                              {unitLabel(profile.unit)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-mono-num text-slate-500 truncate" dir="ltr">
                              {pt.sets_summary
                                .map(
                                  (s) =>
                                    `${formatNumber(convertFromKg(s.weight_kg, profile.unit), profile.number_locale)}×${formatNumber(s.reps, profile.number_locale)}`
                                )
                                .join(' · ')}
                            </span>
                            {deltaKg !== null && deltaDisp !== null && (
                              <span
                                className={`font-mono-num font-bold shrink-0 ${
                                  deltaKg > 0
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : deltaKg < 0
                                      ? 'text-rose-500'
                                      : 'text-slate-400'
                                }`}
                              >
                                {deltaKg > 0
                                  ? `+${formatNumber(deltaDisp, profile.number_locale)} ↑`
                                  : deltaKg < 0
                                    ? `-${formatNumber(deltaDisp, profile.number_locale)} ↓`
                                    : 'ثابت'}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Bottom Analytics Grid: Personal Records Directory + 30-Day Muscle Volume */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Searchable PR Directory */}
            <section className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#131720] p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-[var(--accent)]" />
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    دفتر رکوردهای شخصی (PR)
                  </h3>
                  <span className="text-xs text-slate-400 font-mono-num">
                    ({formatNumber(filteredPRs.length, profile.number_locale)})
                  </span>
                </div>

                {personalRecords.length > 0 && (
                  <div className="relative sm:w-64">
                    <Search className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <input
                      type="text"
                      value={prSearch}
                      onChange={(e) => setPrSearch(e.target.value)}
                      placeholder="پیدا کردن رکورد حرکت..."
                      className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 pr-8 pl-3 text-xs focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                )}
              </div>

              {filteredPRs.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  {personalRecords.length === 0
                    ? 'هنوز رکوردی ثبت نشده است.'
                    : 'رکوردی با این جستجو پیدا نشد.'}
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 max-h-80 overflow-y-auto">
                  <table className="w-full text-right text-xs">
                    <thead className="sticky top-0 bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold">حرکت</th>
                        <th className="py-2.5 px-3 font-semibold">عضله</th>
                        <th className="py-2.5 px-3 font-semibold text-left">رکورد وزنه</th>
                        <th className="py-2.5 px-3 font-semibold text-left">1RM تخمینی</th>
                        <th className="py-2.5 px-3 font-semibold text-left">تکرار</th>
                        <th className="py-2.5 px-3 font-semibold text-left">تاریخ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                      {filteredPRs.map((pr) => {
                        const isSelected = pr.exercise_id === selectedExId;
                        return (
                          <tr
                            key={pr.id}
                            onClick={() => handleSelectExercise(pr.exercise_id, true)}
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-[var(--accent-soft)]'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-900/50'
                            }`}
                          >
                            <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">
                              {pr.exercise_name_fa}
                            </td>
                            <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                              {pr.primary_muscle}
                            </td>
                            <td className="py-2.5 px-3 text-left font-mono-num tabular-nums font-black text-[var(--accent)] whitespace-nowrap">
                              {formatNumber(
                                convertFromKg(pr.max_weight_kg, profile.unit),
                                profile.number_locale
                              )}{' '}
                              {unitLabel(profile.unit)}
                            </td>
                            <td className="py-2.5 px-3 text-left font-mono-num tabular-nums font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                              {formatNumber(
                                convertFromKg(pr.best_e1rm_kg, profile.unit),
                                profile.number_locale
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-left font-mono-num tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                              {formatNumber(pr.max_reps, profile.number_locale)}
                            </td>
                            <td className="py-2.5 px-3 text-left text-slate-500 dark:text-slate-400 whitespace-nowrap">
                              {formatDate(
                                pr.achieved_at,
                                profile.calendar_type,
                                profile.number_locale,
                                'short'
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Interactive 30-Day Muscle Distribution */}
            <section className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#131720] p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[var(--accent)]" />
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    توزیع ست‌های ۳۰ روز
                  </h3>
                </div>
                {progMuscle !== 'همه' && (
                  <button
                    type="button"
                    onClick={() => setProgMuscle('همه')}
                    className="text-[11px] font-bold text-[var(--accent)] hover:underline"
                  >
                    همه عضلات
                  </button>
                )}
              </div>

              {analytics.muscle_distribution.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  پس از ثبت جلسات تمرین، تفکیک عضلات اینجا نمایش داده می‌شود.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {(() => {
                    const totalSets = Math.max(
                      1,
                      analytics.muscle_distribution.reduce((acc, m) => acc + m.sets, 0)
                    );
                    const maxSets = Math.max(1, analytics.muscle_distribution[0]?.sets ?? 1);
                    return analytics.muscle_distribution.slice(0, 7).map((item) => {
                      const barPct = Math.round((item.sets / maxSets) * 100);
                      const sharePct = Math.round((item.sets / totalSets) * 100);
                      const isActiveMuscle = progMuscle === item.muscle;
                      return (
                        <button
                          key={item.muscle}
                          type="button"
                          onClick={() =>
                            setProgMuscle((prev) =>
                              prev === item.muscle ? 'همه' : item.muscle
                            )
                          }
                          className={`w-full text-right p-2 rounded-xl transition-colors space-y-1.5 ${
                            isActiveMuscle
                              ? 'bg-[var(--accent-soft)]'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-900/50'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-slate-800 dark:text-slate-100">
                              {item.muscle}
                            </span>
                            <span className="font-mono-num tabular-nums text-slate-500 dark:text-slate-400">
                              {formatNumber(item.sets, profile.number_locale)} ست
                              <span className="text-slate-400"> · </span>
                              {formatNumber(sharePct, profile.number_locale)}٪
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              style={{ width: `${barPct}%` }}
                              className="h-full rounded-full bg-[var(--accent)] transition-all"
                            />
                          </div>
                        </button>
                      );
                    });
                  })()}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* Sub-tab 2: Goals & Challenges */}
      {subTab === 'goals' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Award className="w-4 h-4 text-[var(--accent)]" />
              <span>هر قدم کوچک در باشگاه شما را به هدف نزدیک‌تر می‌کند.</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setGoalCurrent(computeAutoGoalCurrent(goalType, goalExId));
                setShowGoalModal(true);
              }}
              className="min-h-[42px] px-4 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-extrabold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>تعریف هدف یا چالش</span>
            </button>
          </div>

          {goals.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 p-10 text-center space-y-3">
              <p className="text-sm text-slate-500">
                هنوز هدفی تعریف نکرده‌اید (مثلاً پرس سینه ۱۰۰ کیلو یا ۴ جلسه در هفته).
              </p>
              <button
                type="button"
                onClick={() => {
                  setGoalCurrent(computeAutoGoalCurrent(goalType, goalExId));
                  setShowGoalModal(true);
                }}
                className="min-h-[44px] px-5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-extrabold"
              >
                ساخت اولین هدف
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {goals.map((g) => {
                const isBodyReductionGoal =
                  (g.goal_type === 'body_weight' || g.goal_type === 'body_fat') &&
                  g.current_value > g.target_value;
                const pct = isBodyReductionGoal
                  ? Math.min(100, Math.round((g.target_value / Math.max(0.1, g.current_value)) * 100))
                  : Math.min(100, Math.round((g.current_value / Math.max(0.1, g.target_value)) * 100));
                const done = g.status === 'completed' || (isBodyReductionGoal ? g.current_value <= g.target_value : pct >= 100);
                const isAutoSynced = g.goal_type !== 'challenge';
                return (
                  <div
                    key={g.id}
                    className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] p-5 flex items-center justify-between gap-4"
                  >
                    <div className="space-y-2 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>{done ? 'تکمیل‌شده' : 'در حال پیگیری'}</span>
                        {isAutoSynced && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1 text-[var(--accent)] font-bold">
                              <RefreshCw className="w-3 h-3" />
                              همگام‌سازی خودکار
                            </span>
                          </>
                        )}
                        {g.deadline && (
                          <>
                            <span>·</span>
                            <span>
                              مهلت: {formatDate(g.deadline, profile.calendar_type, profile.number_locale)}
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-white truncate">
                        {g.title}
                      </h3>
                      <div className="text-xs font-mono-num text-slate-600 dark:text-slate-300">
                        {formatNumber(g.current_value, profile.number_locale)} از{' '}
                        {formatNumber(g.target_value, profile.number_locale)} {g.unit}
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        {!done && g.goal_type === 'challenge' && (
                          <button
                            type="button"
                            onClick={() => handleIncrementGoal(g, 1)}
                            className="min-h-[36px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold hover:border-[var(--accent)]"
                          >
                            + ثبت پیشرفت چالش
                          </button>
                        )}
                        {done && (
                          <span className="text-xs font-bold text-emerald-500 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>تبریک! به هدف رسیدید</span>
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteGoal(g)}
                          aria-label="حذف هدف"
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-rose-500 hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <ProgressRing
                      progress={pct}
                      size={84}
                      strokeWidth={8}
                      label={`${formatNumber(pct, profile.number_locale)}٪`}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Sub-tab 3: Body Measurements & Progress Photos */}
      {subTab === 'body' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <section className="lg:col-span-4 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold">شاخص BMI و وضعیت</h3>
                <button
                  type="button"
                  onClick={() => setShowBodyModal(true)}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-extrabold flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>ثبت اندازه جدید</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/70">
                  <div className="text-xs text-slate-500">وزن فعلی</div>
                  <div className="text-xl font-black font-mono-num mt-1">
                    {formatNumber(convertFromKg(latestWeightKg, profile.unit), profile.number_locale)}{' '}
                    <span className="text-xs">{unitLabel(profile.unit)}</span>
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/70">
                  <div className="text-xs text-slate-500">BMI</div>
                  <div className="text-xl font-black font-mono-num mt-1">
                    {formatNumber(bmiInfo.bmi, profile.number_locale, 1)}
                  </div>
                  <div className="text-[11px] text-[var(--accent)] font-bold">{bmiInfo.categoryFa}</div>
                </div>
              </div>
            </section>

            <section className="lg:col-span-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] p-5 space-y-3">
              <h3 className="text-base font-extrabold">نمودار تغییرات وزن</h3>
              <MiniLineChart points={weightTrendPoints} />
            </section>
          </div>

          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {measurements.map((m) => (
              <div
                key={m.id}
                className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold">
                    {formatDate(m.recorded_at, profile.calendar_type, profile.number_locale, 'long')}
                  </span>
                  <button
                    type="button"
                    aria-label="حذف اندازه‌گیری"
                    onClick={() => handleDeleteMeasurement(m.id)}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-rose-500 hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 text-xs">
                  {m.weight_kg !== null && (
                    <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/70">
                      <span className="text-slate-500 block">وزن</span>
                      <strong className="font-mono-num">
                        {formatNumber(convertFromKg(m.weight_kg, profile.unit), profile.number_locale)}{' '}
                        {unitLabel(profile.unit)}
                      </strong>
                    </div>
                  )}
                  {m.body_fat_pct !== null && (
                    <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/70">
                      <span className="text-slate-500 block">چربی</span>
                      <strong className="font-mono-num">
                        {formatNumber(m.body_fat_pct, profile.number_locale)}٪
                      </strong>
                    </div>
                  )}
                  {m.chest_cm !== null && (
                    <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/70">
                      <span className="text-slate-500 block">سینه</span>
                      <strong className="font-mono-num">{formatNumber(m.chest_cm, profile.number_locale)} cm</strong>
                    </div>
                  )}
                  {m.arm_cm !== null && (
                    <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/70">
                      <span className="text-slate-500 block">بازو</span>
                      <strong className="font-mono-num">{formatNumber(m.arm_cm, profile.number_locale)} cm</strong>
                    </div>
                  )}
                  {m.waist_cm !== null && (
                    <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/70">
                      <span className="text-slate-500 block">کمر</span>
                      <strong className="font-mono-num">{formatNumber(m.waist_cm, profile.number_locale)} cm</strong>
                    </div>
                  )}
                  {m.thigh_cm !== null && (
                    <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/70">
                      <span className="text-slate-500 block">ران</span>
                      <strong className="font-mono-num">{formatNumber(m.thigh_cm, profile.number_locale)} cm</strong>
                    </div>
                  )}
                  {m.calf_cm !== null && (
                    <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/70">
                      <span className="text-slate-500 block">ساق</span>
                      <strong className="font-mono-num">{formatNumber(m.calf_cm, profile.number_locale)} cm</strong>
                    </div>
                  )}
                  {m.neck_cm !== null && (
                    <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-900/70">
                      <span className="text-slate-500 block">گردن</span>
                      <strong className="font-mono-num">{formatNumber(m.neck_cm, profile.number_locale)} cm</strong>
                    </div>
                  )}
                </div>

                {m.photo_data && (
                  <Image
                    src={m.photo_data}
                    alt={`عکس پیشرفت ${m.recorded_at}`}
                    width={540}
                    height={360}
                    referrerPolicy="no-referrer"
                    className="w-full max-h-60 object-cover rounded-2xl border border-slate-200 dark:border-slate-800"
                  />
                )}
              </div>
            ))}
          </section>
        </div>
      )}

      {/* Goal Modal */}
      {showGoalModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowGoalModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#131720] border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black">هدف یا چالش جدید</h3>
              <button
                type="button"
                onClick={() => setShowGoalModal(false)}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveGoal} className="space-y-3">
              <label className="block">
                <span className="text-xs text-slate-500">نوع هدف</span>
                <select
                  value={goalType}
                  onChange={(e) => {
                    const t = e.target.value as GoalType;
                    setGoalType(t);
                    const spec = GOAL_TYPES.find((x) => x.id === t);
                    if (spec) {
                      setGoalUnit(
                        spec.defaultUnit === 'kg' ? unitLabel(profile.unit) : spec.defaultUnit
                      );
                    }
                    setGoalCurrent(computeAutoGoalCurrent(t, goalExId));
                  }}
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm"
                >
                  {GOAL_TYPES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>

              {goalType === 'exercise_weight' && (
                <label className="block">
                  <span className="text-xs text-slate-500">حرکت مرتبط</span>
                  <select
                    value={goalExId}
                    onChange={(e) => {
                      const nextId = Number(e.target.value);
                      setGoalExId(nextId);
                      setGoalCurrent(computeAutoGoalCurrent(goalType, nextId));
                    }}
                    className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm"
                  >
                    {exercises.map((ex) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.name_fa}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label className="block">
                <span className="text-xs text-slate-500">عنوان هدف</span>
                <input
                  type="text"
                  required
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  placeholder="مثلاً پرس سینه ۱۰۰ کیلو یا ۴ جلسه این هفته"
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm"
                />
              </label>

              <div className="grid grid-cols-3 gap-2">
                <label className="block">
                  <span className="text-xs text-slate-500">
                    {goalType === 'challenge' ? 'مقدار فعلی' : 'مقدار فعلی (خودکار)'}
                  </span>
                  <input
                    type="number"
                    step="0.5"
                    value={goalCurrent}
                    onChange={(e) => setGoalCurrent(e.target.value)}
                    className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm font-mono-num"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-slate-500">مقدار هدف</span>
                  <input
                    type="number"
                    step="0.5"
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(e.target.value)}
                    className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm font-mono-num"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-slate-500">واحد</span>
                  <input
                    type="text"
                    value={goalUnit}
                    onChange={(e) => setGoalUnit(e.target.value)}
                    className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm"
                  />
                </label>
              </div>

              <div className="block">
                <span className="text-xs text-slate-500 block mb-1">مهلت زمانی (اختیاری)</span>
                <DatePickerField
                  value={goalDeadline}
                  onChange={setGoalDeadline}
                  calendarType={profile.calendar_type}
                  locale={profile.number_locale}
                  allowClear
                  placeholder="بدون مهلت مشخص"
                />
              </div>

              <button
                type="submit"
                disabled={savingGoal}
                className="w-full min-h-[46px] rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-sm"
              >
                {savingGoal ? 'در حال ثبت...' : 'ذخیره هدف'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Body Measurement Modal */}
      {showBodyModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setShowBodyModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#131720] border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-2xl my-8"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black">ثبت اندازه‌گیری بدن</h3>
              <button
                type="button"
                onClick={() => setShowBodyModal(false)}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMeasurement} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="block">
                  <span className="text-xs text-slate-500 block mb-1">تاریخ</span>
                  <DatePickerField
                    value={mDate}
                    onChange={setMDate}
                    calendarType={profile.calendar_type}
                    locale={profile.number_locale}
                  />
                </div>
                <label className="block">
                  <span className="text-xs text-slate-500">وزن ({unitLabel(profile.unit)})</span>
                  <input
                    type="number"
                    step="0.1"
                    value={mWeight}
                    onChange={(e) => setMWeight(e.target.value)}
                    className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm font-mono-num"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { label: 'چربی (٪)', val: mBodyFat, set: setMBodyFat },
                  { label: 'سینه (cm)', val: mChest, set: setMChest },
                  { label: 'بازو (cm)', val: mArm, set: setMArm },
                  { label: 'کمر (cm)', val: mWaist, set: setMWaist },
                  { label: 'ران (cm)', val: mThigh, set: setMThigh },
                  { label: 'ساق (cm)', val: mCalf, set: setMCalf },
                  { label: 'گردن (cm)', val: mNeck, set: setMNeck },
                ].map((f) => (
                  <label key={f.label} className="block">
                    <span className="text-[11px] text-slate-500">{f.label}</span>
                    <input
                      type="number"
                      step="0.5"
                      value={f.val}
                      onChange={(e) => f.set(e.target.value)}
                      className="mt-1 w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-2.5 text-xs font-mono-num"
                    />
                  </label>
                ))}
              </div>

              <label className="block">
                <span className="text-xs text-slate-500 block mb-1.5">عکس پیشرفت لوکال (اختیاری)</span>
                <div className="flex items-center gap-3">
                  <label className="min-h-[42px] px-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-xs font-bold flex items-center gap-2 cursor-pointer">
                    <Camera className="w-4 h-4 text-[var(--accent)]" />
                    <span>انتخاب عکس</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                  {mPhoto && (
                    <span className="text-xs text-emerald-500 font-bold">عکس آماده ذخیره</span>
                  )}
                </div>
              </label>

              <input
                type="text"
                value={mNotes}
                onChange={(e) => setMNotes(e.target.value)}
                placeholder="یادداشت (مثلاً صبح ناشتا)..."
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm"
              />

              <button
                type="submit"
                disabled={savingBody}
                className="w-full min-h-[46px] rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-sm"
              >
                {savingBody ? 'در حال ثبت...' : 'ثبت اندازه‌گیری'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
