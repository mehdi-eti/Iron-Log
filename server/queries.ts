import { getDb } from './db';
import type {
  BodyMeasurement,
  BootstrapPayload,
  DashboardAnalytics,
  Exercise,
  ExerciseProgressionPoint,
  ExerciseProgressionSummary,
  ExerciseTrend,
  Goal,
  MuscleGroup,
  PersonalRecord,
  ProgramExercise,
  SetType,
  SmartExerciseInsight,
  TrainingDay,
  TrainingProgram,
  UserProfile,
  WorkoutNote,
  WorkoutSession,
  WorkoutSet,
} from '@/types/ironlog';
import { calculateEpley1RM } from '@/lib/fitness-math';
import { addDaysISO, formatDate, getStartOfIranWeekISO, getTodayISO } from '@/lib/jalali';
import { listPublicAiProviders } from './ai-providers';

interface RawProfileRow {
  id: number;
  name: string;
  age: number | null;
  weight_kg: number;
  height_cm: number;
  experience_level: UserProfile['experience_level'];
  weekly_days: number;
  preferred_system: UserProfile['preferred_system'];
  unit: UserProfile['unit'];
  number_locale: UserProfile['number_locale'];
  calendar_type: UserProfile['calendar_type'];
  theme: UserProfile['theme'];
  accent: UserProfile['accent'];
  default_rest_sec: number;
  sound_enabled: number;
  haptic_enabled: number;
  onboarded: number;
  created_at: string;
  updated_at: string;
}

export function getProfile(): UserProfile {
  const db = getDb();
  const row = db.prepare('SELECT * FROM profile WHERE id = 1').get() as RawProfileRow;
  return {
    ...row,
    sound_enabled: Boolean(row.sound_enabled),
    haptic_enabled: Boolean(row.haptic_enabled),
    onboarded: Boolean(row.onboarded),
  };
}

export function getAllExercises(): Exercise[] {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM exercises ORDER BY is_custom DESC, primary_muscle ASC, id ASC')
    .all() as (Omit<Exercise, 'is_custom'> & { is_custom: number })[];
  return rows.map((r) => ({ ...r, is_custom: Boolean(r.is_custom) }));
}

export function getAllPrograms(exercisesList?: Exercise[]): TrainingProgram[] {
  const db = getDb();
  const exercises = exercisesList ?? getAllExercises();
  const exMap = new Map(exercises.map((e) => [e.id, e]));

  const progRows = db
    .prepare('SELECT * FROM training_programs ORDER BY is_active DESC, id ASC')
    .all() as (Omit<TrainingProgram, 'is_active' | 'days'> & { is_active: number })[];

  const dayRows = db
    .prepare('SELECT * FROM training_days ORDER BY day_order ASC, id ASC')
    .all() as Omit<TrainingDay, 'exercises'>[];

  const peRows = db
    .prepare('SELECT * FROM program_exercises ORDER BY sort_order ASC, id ASC')
    .all() as ProgramExercise[];

  const peByDay = new Map<number, ProgramExercise[]>();
  for (const pe of peRows) {
    const list = peByDay.get(pe.training_day_id) ?? [];
    list.push({ ...pe, exercise: exMap.get(pe.exercise_id) });
    peByDay.set(pe.training_day_id, list);
  }

  const daysByProg = new Map<number, TrainingDay[]>();
  for (const d of dayRows) {
    const list = daysByProg.get(d.program_id) ?? [];
    list.push({ ...d, exercises: peByDay.get(d.id) ?? [] });
    daysByProg.set(d.program_id, list);
  }

  return progRows.map((p) => ({
    ...p,
    is_active: Boolean(p.is_active),
    days: daysByProg.get(p.id) ?? [],
  }));
}

export function getAllSessions(): WorkoutSession[] {
  const db = getDb();
  const sessionRows = db
    .prepare('SELECT * FROM workout_sessions ORDER BY session_date DESC, id DESC')
    .all() as Omit<WorkoutSession, 'sets'>[];

  const setRows = db
    .prepare(`
      SELECT ws.*, e.name_fa as exercise_name_fa, e.name_en as exercise_name_en, e.primary_muscle as primary_muscle
      FROM workout_sets ws
      JOIN exercises e ON e.id = ws.exercise_id
      ORDER BY ws.session_id DESC, ws.id ASC
    `)
    .all() as (Omit<WorkoutSet, 'is_pr'> & { is_pr: number })[];

  const setsBySession = new Map<number, WorkoutSet[]>();
  for (const s of setRows) {
    const list = setsBySession.get(s.session_id) ?? [];
    list.push({
      ...s,
      set_type: s.set_type === 'warmup' ? 'warmup' : 'normal',
      is_pr: Boolean(s.is_pr),
    });
    setsBySession.set(s.session_id, list);
  }

  return sessionRows.map((sess) => ({
    ...sess,
    sets: setsBySession.get(sess.id) ?? [],
  }));
}

export function getAllPersonalRecords(): PersonalRecord[] {
  const db = getDb();
  return db
    .prepare(`
      SELECT pr.*, e.name_fa as exercise_name_fa, e.name_en as exercise_name_en, e.primary_muscle as primary_muscle
      FROM personal_records pr
      JOIN exercises e ON e.id = pr.exercise_id
      ORDER BY pr.achieved_at DESC, pr.best_e1rm_kg DESC
    `)
    .all() as PersonalRecord[];
}

export function recalculatePersonalRecords(targetExerciseIds?: number[]): void {
  const db = getDb();
  const idsToRebuild =
    targetExerciseIds && targetExerciseIds.length > 0
      ? Array.from(new Set(targetExerciseIds))
      : (db.prepare('SELECT DISTINCT exercise_id FROM workout_sets').all() as { exercise_id: number }[]).map(
          (r) => r.exercise_id
        );

  const tx = db.transaction(() => {
    if (!targetExerciseIds) {
      db.prepare('DELETE FROM personal_records').run();
    } else {
      const del = db.prepare('DELETE FROM personal_records WHERE exercise_id = ?');
      for (const id of idsToRebuild) del.run(id);
    }

    const upsert = db.prepare(`
      INSERT INTO personal_records (
        exercise_id, max_weight_kg, max_reps, max_volume_kg, best_e1rm_kg, achieved_at, session_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(exercise_id) DO UPDATE SET
        max_weight_kg = excluded.max_weight_kg,
        max_reps = excluded.max_reps,
        max_volume_kg = excluded.max_volume_kg,
        best_e1rm_kg = excluded.best_e1rm_kg,
        achieved_at = excluded.achieved_at,
        session_id = excluded.session_id
    `);

    const getSetsForEx = db.prepare(`
      SELECT ws.id, ws.weight_kg, ws.reps, ws.session_id, s.session_date
      FROM workout_sets ws
      JOIN workout_sessions s ON s.id = ws.session_id
      WHERE ws.exercise_id = ? AND ws.weight_kg > 0 AND ws.reps > 0
        AND COALESCE(ws.set_type, 'normal') != 'warmup'
      ORDER BY s.session_date ASC, ws.id ASC
    `);

    const resetWarmupPrs = db.prepare(`
      UPDATE workout_sets SET is_pr = 0
      WHERE exercise_id = ? AND COALESCE(set_type, 'normal') = 'warmup'
    `);
    const markPr = db.prepare('UPDATE workout_sets SET is_pr = ? WHERE id = ?');

    for (const exId of idsToRebuild) {
      resetWarmupPrs.run(exId);
      const sets = getSetsForEx.all(exId) as {
        id: number;
        weight_kg: number;
        reps: number;
        session_id: number;
        session_date: string;
      }[];
      if (sets.length === 0) continue;

      let maxWeight = 0;
      let maxReps = 0;
      let maxVol = 0;
      let bestE1RM = 0;
      let achievedAt = sets[0].session_date;
      let bestSessionId = sets[0].session_id;

      for (const st of sets) {
        const vol = st.weight_kg * st.reps;
        const e1rm = calculateEpley1RM(st.weight_kg, st.reps);
        const brokePr = st.weight_kg > maxWeight || e1rm > bestE1RM;
        markPr.run(brokePr ? 1 : 0, st.id);

        if (st.weight_kg > maxWeight) maxWeight = st.weight_kg;
        if (st.reps > maxReps) maxReps = st.reps;
        if (vol > maxVol) maxVol = vol;
        if (e1rm >= bestE1RM) {
          bestE1RM = e1rm;
          achievedAt = st.session_date;
          bestSessionId = st.session_id;
        }
      }

      upsert.run(exId, maxWeight, maxReps, Math.round(maxVol * 10) / 10, bestE1RM, achievedAt, bestSessionId);
    }
  });

  tx();
}

export function getExerciseInsight(exerciseId: number): SmartExerciseInsight {
  const db = getDb();
  const ex = db.prepare('SELECT id, name_fa FROM exercises WHERE id = ?').get(exerciseId) as
    | { id: number; name_fa: string }
    | undefined;

  const sessionStats = db
    .prepare(`
      SELECT s.id as session_id, s.session_date,
             MAX(ws.weight_kg) as max_weight,
             MAX(CASE WHEN ws.weight_kg = (
               SELECT MAX(w2.weight_kg) FROM workout_sets w2
               WHERE w2.session_id = s.id AND w2.exercise_id = ? AND COALESCE(w2.set_type, 'normal') != 'warmup'
             ) THEN ws.reps ELSE 0 END) as reps_at_max
      FROM workout_sets ws
      JOIN workout_sessions s ON s.id = ws.session_id
      WHERE ws.exercise_id = ? AND ws.reps > 0 AND COALESCE(ws.set_type, 'normal') != 'warmup'
      GROUP BY s.id
      ORDER BY s.session_date DESC, s.id DESC
      LIMIT 4
    `)
    .all(exerciseId, exerciseId) as {
    session_id: number;
    session_date: string;
    max_weight: number;
    reps_at_max: number;
  }[];

  if (sessionStats.length === 0) {
    return {
      exercise_id: exerciseId,
      exercise_name_fa: ex?.name_fa ?? '',
      last_best_weight_kg: null,
      last_best_reps: null,
      last_session_date: null,
      plateau_detected: false,
      suggestion_text: 'اولین ثبت این حرکت! وزنه‌ای انتخاب کنید که با فرم تمیز ۸ تا ۱۰ تکرار بزنید.',
      recommended_weight_kg: null,
      recommended_reps: null,
    };
  }

  const latest = sessionStats[0];
  let plateau = false;
  if (sessionStats.length >= 3) {
    const [a, b, c] = sessionStats;
    if (
      Math.abs(a.max_weight - b.max_weight) < 0.1 &&
      Math.abs(b.max_weight - c.max_weight) < 0.1 &&
      a.reps_at_max <= b.reps_at_max &&
      b.reps_at_max <= c.reps_at_max
    ) {
      plateau = true;
    }
  }

  const nextWeight = latest.max_weight > 0 ? Math.round((latest.max_weight + 2.5) * 10) / 10 : 2.5;
  const suggestionText = plateau
    ? `وزنه در ۳ جلسه اخیر ثابت مانده؛ امروز +۲.۵ کیلو (${nextWeight}kg) یا +۱ تا ۲ تکرار بیشتر امتحان کنید.`
    : `بهترین ست قبلی: ${latest.max_weight}kg × ${latest.reps_at_max} تکرار. هدف امروز: ۱ تکرار بیشتر یا +۲.۵kg.`;

  return {
    exercise_id: exerciseId,
    exercise_name_fa: ex?.name_fa ?? '',
    last_best_weight_kg: latest.max_weight,
    last_best_reps: latest.reps_at_max,
    last_session_date: latest.session_date,
    plateau_detected: plateau,
    suggestion_text: suggestionText,
    recommended_weight_kg: plateau ? nextWeight : latest.max_weight,
    recommended_reps: plateau ? latest.reps_at_max : latest.reps_at_max + 1,
  };
}

export function computeDashboardAnalytics(
  profile: UserProfile,
  programs: TrainingProgram[],
  sessions: WorkoutSession[],
  personalRecords: PersonalRecord[]
): DashboardAnalytics {
  const todayISO = getTodayISO();
  const thisWeekStart = getStartOfIranWeekISO(todayISO);
  const prevWeekStart = addDaysISO(thisWeekStart, -7);

  const completedSessions = sessions.filter((s) => s.status === 'completed');
  const thisWeekSessions = completedSessions.filter((s) => s.session_date >= thisWeekStart && s.session_date <= todayISO);
  const prevWeekSessions = completedSessions.filter(
    (s) => s.session_date >= prevWeekStart && s.session_date < thisWeekStart
  );

  const weeklyVolume = Math.round(thisWeekSessions.reduce((a, b) => a + b.total_volume_kg, 0));
  const prevWeeklyVolume = Math.round(prevWeekSessions.reduce((a, b) => a + b.total_volume_kg, 0));
  const volumeChangePct =
    prevWeeklyVolume > 0 ? Math.round(((weeklyVolume - prevWeeklyVolume) / prevWeeklyVolume) * 100) : 0;

  // Fair weekly streak: counts consecutive Iran weeks (Sat..Fri) hitting target OR active current week
  const weekCounts = new Map<string, number>();
  for (const s of completedSessions) {
    const wk = getStartOfIranWeekISO(s.session_date);
    weekCounts.set(wk, (weekCounts.get(wk) ?? 0) + 1);
  }

  let streakWeeks = 0;
  const targetDays = Math.max(1, profile.weekly_days || 3);
  if ((weekCounts.get(thisWeekStart) ?? 0) > 0) {
    streakWeeks = 1;
    let cursor = prevWeekStart;
    while ((weekCounts.get(cursor) ?? 0) >= Math.max(1, targetDays - 1)) {
      streakWeeks++;
      cursor = addDaysISO(cursor, -7);
    }
  } else {
    let cursor = prevWeekStart;
    while ((weekCounts.get(cursor) ?? 0) >= Math.max(1, targetDays - 1)) {
      streakWeeks++;
      cursor = addDaysISO(cursor, -7);
    }
  }

  // Fair active day cadence (rest days up to 3 days don't break active momentum)
  let streakDays = 0;
  let streakMessage = 'اولین تمرین این هفته را ثبت کنید تا استریک شما آغاز شود.';
  if (completedSessions.length > 0) {
    const uniqueDates = Array.from(new Set(completedSessions.map((s) => s.session_date))).sort().reverse();
    const latestDate = uniqueDates[0];
    const gapFromToday = Math.round(
      (new Date(todayISO).getTime() - new Date(latestDate).getTime()) / (1000 * 60 * 60 * 24)
    );
    if (gapFromToday <= 3) {
      streakDays = 1;
      for (let i = 1; i < uniqueDates.length; i++) {
        const diff = Math.round(
          (new Date(uniqueDates[i - 1]).getTime() - new Date(uniqueDates[i]).getTime()) /
            (1000 * 60 * 60 * 24)
        );
        if (diff <= 3) streakDays++;
        else break;
      }
      streakMessage =
        gapFromToday === 0
          ? 'تمرین امروز ثبت شده — ریکاوری و تغذیه عالی!'
          : gapFromToday === 1
          ? 'روز استراحت مجاز؛ ریتم تمرین شما کاملاً حفظ شده است.'
          : `${gapFromToday} روز از آخرین جلسه گذشته؛ امروز بهترین زمان تمرین بعدی است.`;
    } else {
      streakMessage = 'وقفه بیش از ۳ روز؛ با جلسه امروز دوباره استریک را بسازید.';
    }
  }

  // Next day prediction from active program
  const activeProg = programs.find((p) => p.is_active) ?? programs[0] ?? null;
  let nextDay: TrainingDay | null = null;
  if (activeProg && activeProg.days.length > 0) {
    const lastProgSession = completedSessions.find((s) => s.program_id === activeProg.id && s.training_day_id);
    if (lastProgSession) {
      const lastIdx = activeProg.days.findIndex((d) => d.id === lastProgSession.training_day_id);
      nextDay = activeProg.days[(lastIdx + 1) % activeProg.days.length];
    } else {
      nextDay = activeProg.days[0];
    }
  }

  // Last 6 weeks volume series
  const weeklySeries: { label: string; volumeKg: number; sessions: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const wkStart = addDaysISO(thisWeekStart, -7 * i);
    const wkEnd = addDaysISO(wkStart, 6);
    const wkSessions = completedSessions.filter(
      (s) => s.session_date >= wkStart && s.session_date <= wkEnd
    );
    weeklySeries.push({
      label: formatDate(wkStart, profile.calendar_type, profile.number_locale, 'short'),
      volumeKg: Math.round(wkSessions.reduce((a, b) => a + b.total_volume_kg, 0)),
      sessions: wkSessions.length,
    });
  }

  // Muscle distribution across last 30 days
  const thirtyDaysAgo = addDaysISO(todayISO, -30);
  const muscleMap = new Map<string, { sets: number; volumeKg: number }>();
  for (const s of completedSessions) {
    if (s.session_date < thirtyDaysAgo) continue;
    for (const st of s.sets) {
      if (st.set_type === 'warmup') continue;
      const m = st.primary_muscle ?? 'سایر';
      const cur = muscleMap.get(m) ?? { sets: 0, volumeKg: 0 };
      cur.sets += 1;
      cur.volumeKg += st.weight_kg * st.reps;
      muscleMap.set(m, cur);
    }
  }
  const muscleDistribution = Array.from(muscleMap.entries())
    .map(([muscle, val]) => ({
      muscle,
      sets: val.sets,
      volumeKg: Math.round(val.volumeKg),
    }))
    .sort((a, b) => b.sets - a.sets);

  // Plateau alerts on active program exercises
  const plateauAlerts: SmartExerciseInsight[] = [];
  if (nextDay) {
    for (const pe of nextDay.exercises.slice(0, 6)) {
      const insight = getExerciseInsight(pe.exercise_id);
      if (insight.plateau_detected) {
        plateauAlerts.push(insight);
      }
    }
  }

  // Per-exercise progression summaries across all completed sessions (chronological)
  const prByEx = new Map(personalRecords.map((pr) => [pr.exercise_id, pr]));
  const chronologicalSessions = [...completedSessions].sort((a, b) => {
    if (a.session_date !== b.session_date) {
      return a.session_date.localeCompare(b.session_date);
    }
    return a.id - b.id;
  });

  const exBuckets = new Map<
    number,
    {
      exercise_name_fa: string;
      exercise_name_en: string;
      primary_muscle: MuscleGroup;
      points: ExerciseProgressionPoint[];
    }
  >();

  for (const sess of chronologicalSessions) {
    const setsByEx = new Map<number, WorkoutSet[]>();
    for (const st of sess.sets) {
      if (st.set_type === 'warmup' || st.reps <= 0) continue;
      const list = setsByEx.get(st.exercise_id) ?? [];
      list.push(st);
      setsByEx.set(st.exercise_id, list);
    }

    for (const [exId, exSets] of setsByEx.entries()) {
      const maxWeight = Math.max(...exSets.map((s) => s.weight_kg));
      const setsAtMax = exSets.filter((s) => Math.abs(s.weight_kg - maxWeight) < 0.05);
      const repsAtMax = setsAtMax.length > 0 ? Math.max(...setsAtMax.map((s) => s.reps)) : exSets[0].reps;
      const bestE1rm = Math.max(
        ...exSets.map((s) => calculateEpley1RM(s.weight_kg, s.reps))
      );
      const volumeKg = Math.round(
        exSets.reduce((acc, s) => acc + s.weight_kg * s.reps, 0) * 10
      ) / 10;

      const bucket = exBuckets.get(exId) ?? {
        exercise_name_fa: exSets[0].exercise_name_fa || `حرکت ${exId}`,
        exercise_name_en: exSets[0].exercise_name_en || '',
        primary_muscle: exSets[0].primary_muscle || 'سینه',
        points: [],
      };

      bucket.points.push({
        session_id: sess.id,
        session_date: sess.session_date,
        day_name: sess.day_name,
        max_weight_kg: Math.round(maxWeight * 10) / 10,
        reps_at_max: repsAtMax,
        best_e1rm_kg: Math.round(bestE1rm * 10) / 10,
        volume_kg: volumeKg,
        sets_count: exSets.length,
        sets_summary: exSets.map((s) => ({
          weight_kg: s.weight_kg,
          reps: s.reps,
          set_type: (s.set_type === 'warmup' ? 'warmup' : 'normal') as SetType,
        })),
      });
      exBuckets.set(exId, bucket);
    }
  }

  const exerciseProgressions: ExerciseProgressionSummary[] = [];
  for (const [exId, bucket] of exBuckets.entries()) {
    const pts = bucket.points;
    if (pts.length === 0) continue;
    const latest = pts[pts.length - 1];
    const prev = pts.length >= 2 ? pts[pts.length - 2] : null;
    const weightDelta = prev
      ? Math.round((latest.max_weight_kg - prev.max_weight_kg) * 10) / 10
      : 0;
    const e1rmDelta = prev
      ? Math.round((latest.best_e1rm_kg - prev.best_e1rm_kg) * 10) / 10
      : 0;
    const volumeDeltaPct =
      prev && prev.volume_kg > 0
        ? Math.round(((latest.volume_kg - prev.volume_kg) / prev.volume_kg) * 100)
        : null;

    let trend: ExerciseTrend = 'new';
    let trendReasonFa = 'اولین جلسه ثبت‌شده — با ثبت جلسه بعدی روند تغییر مشخص می‌شود.';

    if (prev) {
      const sameWeightRepsDelta =
        Math.abs(weightDelta) < 0.25 ? latest.reps_at_max - prev.reps_at_max : 0;

      if (weightDelta >= 0.5 || e1rmDelta >= 0.5 || sameWeightRepsDelta > 0) {
        trend = 'improving';
        if (weightDelta >= 0.5) {
          trendReasonFa = 'افزایش وزنه نسبت به جلسه قبل';
        } else if (sameWeightRepsDelta > 0) {
          trendReasonFa = 'افزایش تعداد تکرار در همان وزنه';
        } else {
          trendReasonFa = 'بهبود قدرت تخمینی (1RM) نسبت به جلسه قبل';
        }
      } else if (weightDelta <= -0.5 || e1rmDelta <= -1) {
        trend = 'declining';
        trendReasonFa =
          weightDelta <= -0.5
            ? 'کاهش وزنه نسبت به جلسه قبل'
            : 'کاهش تعداد تکرار یا فشار تمرینی نسبت به جلسه قبل';
      } else {
        trend = 'plateau';
        const recentThreeFlat =
          pts.length >= 3 &&
          Math.abs(pts[pts.length - 1].max_weight_kg - pts[pts.length - 3].max_weight_kg) < 0.25 &&
          pts[pts.length - 1].reps_at_max <= pts[pts.length - 3].reps_at_max;
        trendReasonFa = recentThreeFlat
          ? 'در ۳ جلسه اخیر وزنه و تکرار ثابت مانده است'
          : 'وزنه و تکرار مشابه جلسه قبل (ثابت)';
      }
    }

    const pr = prByEx.get(exId);
    exerciseProgressions.push({
      exercise_id: exId,
      exercise_name_fa: bucket.exercise_name_fa,
      exercise_name_en: bucket.exercise_name_en,
      primary_muscle: bucket.primary_muscle,
      sessions_count: pts.length,
      latest_date: latest.session_date,
      latest_max_weight_kg: latest.max_weight_kg,
      latest_reps_at_max: latest.reps_at_max,
      latest_best_e1rm_kg: latest.best_e1rm_kg,
      latest_volume_kg: latest.volume_kg,
      prev_max_weight_kg: prev?.max_weight_kg ?? null,
      prev_reps_at_max: prev?.reps_at_max ?? null,
      prev_best_e1rm_kg: prev?.best_e1rm_kg ?? null,
      weight_delta_kg: weightDelta,
      e1rm_delta_kg: e1rmDelta,
      volume_delta_pct: volumeDeltaPct,
      pr_max_weight_kg: pr?.max_weight_kg ?? latest.max_weight_kg,
      pr_best_e1rm_kg: pr?.best_e1rm_kg ?? latest.best_e1rm_kg,
      trend,
      trend_reason_fa: trendReasonFa,
      history_points: pts.slice(-20),
    });
  }

  exerciseProgressions.sort((a, b) => {
    if (a.latest_date !== b.latest_date) {
      return b.latest_date.localeCompare(a.latest_date);
    }
    return b.sessions_count - a.sessions_count;
  });

  return {
    total_sessions: completedSessions.length,
    sessions_this_week: thisWeekSessions.length,
    weekly_target: targetDays,
    streak_weeks: streakWeeks,
    streak_days: streakDays,
    streak_status_message: streakMessage,
    weekly_volume_kg: weeklyVolume,
    prev_weekly_volume_kg: prevWeeklyVolume,
    volume_change_pct: volumeChangePct,
    next_day: nextDay,
    weekly_volume_series: weeklySeries,
    muscle_distribution: muscleDistribution,
    recent_prs: personalRecords.slice(0, 5),
    plateau_alerts: plateauAlerts,
    exercise_progressions: exerciseProgressions,
  };
}

export function recalculateGoalsProgress(
  profile: UserProfile,
  sessions: WorkoutSession[],
  personalRecords: PersonalRecord[]
): void {
  const db = getDb();
  const goals = db
    .prepare("SELECT * FROM goals WHERE status != 'paused'")
    .all() as {
    id: number;
    goal_type: Goal['goal_type'];
    exercise_id: number | null;
    current_value: number;
    target_value: number;
    unit: string;
    status: Goal['status'];
  }[];

  if (goals.length === 0) return;

  const todayISO = getTodayISO();
  const thisWeekStart = getStartOfIranWeekISO(todayISO);
  const completedSessions = sessions.filter((s) => s.status === 'completed');
  const thisWeekSessions = completedSessions.filter(
    (s) => s.session_date >= thisWeekStart && s.session_date <= todayISO
  );
  const thisWeekCount = thisWeekSessions.length;
  const thisWeekVolumeKg = thisWeekSessions.reduce((acc, s) => acc + s.total_volume_kg, 0);

  const prMap = new Map(personalRecords.map((pr) => [pr.exercise_id, pr]));
  const latestWeightRow = db
    .prepare('SELECT weight_kg FROM body_measurements WHERE weight_kg IS NOT NULL ORDER BY recorded_at DESC, id DESC LIMIT 1')
    .get() as { weight_kg: number } | undefined;
  const latestBodyFatRow = db
    .prepare('SELECT body_fat_pct FROM body_measurements WHERE body_fat_pct IS NOT NULL ORDER BY recorded_at DESC, id DESC LIMIT 1')
    .get() as { body_fat_pct: number } | undefined;

  const latestWeightKg = latestWeightRow?.weight_kg ?? profile.weight_kg;

  const toGoalWeightUnit = (kg: number, goalUnit: string): number => {
    const isLb = goalUnit.toLowerCase().includes('lb') || goalUnit.includes('پوند');
    const val = isLb ? kg * 2.20462262 : kg;
    return Math.round(val * 10) / 10;
  };

  const updateStmt = db.prepare('UPDATE goals SET current_value = ?, status = ? WHERE id = ?');

  const tx = db.transaction(() => {
    for (const g of goals) {
      if (g.goal_type === 'challenge') continue;

      let nextVal = g.current_value;
      let completed = g.status === 'completed';

      if (g.goal_type === 'exercise_weight' && g.exercise_id) {
        const pr = prMap.get(g.exercise_id);
        if (pr) {
          nextVal = toGoalWeightUnit(pr.max_weight_kg, g.unit);
          completed = nextVal >= g.target_value;
        }
      } else if (g.goal_type === 'weekly_sessions') {
        nextVal = thisWeekCount;
        completed = nextVal >= g.target_value;
      } else if (g.goal_type === 'volume') {
        nextVal = Math.round(toGoalWeightUnit(thisWeekVolumeKg, g.unit));
        completed = nextVal >= g.target_value;
      } else if (g.goal_type === 'body_weight') {
        nextVal = toGoalWeightUnit(latestWeightKg, g.unit);
        // Support both cutting and bulking goals seamlessly
        if (g.current_value > g.target_value) {
          completed = nextVal <= g.target_value;
        } else if (g.current_value < g.target_value) {
          completed = nextVal >= g.target_value;
        } else {
          completed = Math.abs(nextVal - g.target_value) <= 0.2;
        }
      } else if (g.goal_type === 'body_fat' && latestBodyFatRow) {
        nextVal = Math.round(latestBodyFatRow.body_fat_pct * 10) / 10;
        completed = nextVal > 0 && nextVal <= g.target_value;
      }

      const nextStatus: Goal['status'] = completed ? 'completed' : 'active';
      if (nextVal !== g.current_value || nextStatus !== g.status) {
        updateStmt.run(nextVal, nextStatus, g.id);
      }
    }
  });

  tx();
}

export function getBootstrapData(): BootstrapPayload {
  const db = getDb();
  const profile = getProfile();
  const exercises = getAllExercises();
  const programs = getAllPrograms(exercises);
  const sessions = getAllSessions();
  const personalRecords = getAllPersonalRecords();

  recalculateGoalsProgress(profile, sessions, personalRecords);

  const goals = db
    .prepare(`
      SELECT g.*, e.name_fa as exercise_name_fa
      FROM goals g
      LEFT JOIN exercises e ON e.id = g.exercise_id
      ORDER BY CASE WHEN g.status = 'active' THEN 0 ELSE 1 END, g.id DESC
    `)
    .all() as Goal[];

  const measurements = db
    .prepare('SELECT * FROM body_measurements ORDER BY recorded_at DESC, id DESC')
    .all() as BodyMeasurement[];

  const notes = db
    .prepare('SELECT * FROM notes ORDER BY created_at DESC, id DESC LIMIT 50')
    .all() as WorkoutNote[];

  const analytics = computeDashboardAnalytics(profile, programs, sessions, personalRecords);
  const aiProviders = listPublicAiProviders();
  const hasEnvGeminiKey = Boolean(
    process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
  );

  return {
    profile,
    programs,
    exercises,
    sessions,
    personalRecords,
    goals,
    measurements,
    notes,
    analytics,
    aiProviders,
    hasEnvGeminiKey,
  };
}
