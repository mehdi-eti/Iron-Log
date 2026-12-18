import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { getBootstrapData, recalculatePersonalRecords } from '@/server/queries';
import { getTodayISO } from '@/lib/jalali';

interface IncomingSet {
  exercise_id: number;
  set_number: number;
  weight_kg: number;
  reps: number;
  rpe?: number | null;
  rest_sec?: number;
  status?: 'completed' | 'incomplete' | 'failed';
  set_type?: 'normal' | 'warmup';
  notes?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const db = getDb();

    const sets: IncomingSet[] = Array.isArray(body.sets) ? body.sets : [];
    const validSets = sets.filter(
      (s) => Number(s.exercise_id) > 0 && Number(s.reps) > 0 && Number(s.weight_kg) >= 0
    );

    if (validSets.length === 0) {
      return NextResponse.json({ error: 'حداقل یک ست معتبر با تعداد تکرار مثبت ثبت کنید.' }, { status: 400 });
    }

    const totalVolume = validSets
      .filter((s) => s.set_type !== 'warmup')
      .reduce(
        (acc, s) => acc + Math.max(0, Number(s.weight_kg)) * Math.max(0, Number(s.reps)),
        0
      );

    const sessionDate =
      typeof body.session_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.session_date)
        ? body.session_date
        : getTodayISO();

    const dayName =
      typeof body.day_name === 'string' && body.day_name.trim() ? body.day_name.trim() : 'تمرین روزانه';

    const touchedExercises = new Set<number>();

    const tx = db.transaction(() => {
      const sRes = db
        .prepare(`
          INSERT INTO workout_sessions (
            program_id, training_day_id, day_name, session_date,
            started_at, completed_at, duration_min, total_volume_kg, notes, status
          ) VALUES (?, ?, ?, ?, datetime('now'), datetime('now'), ?, ?, ?, 'completed')
        `)
        .run(
          body.program_id ? Number(body.program_id) : null,
          body.training_day_id ? Number(body.training_day_id) : null,
          dayName,
          sessionDate,
          Math.max(5, Math.min(360, Number(body.duration_min || 50))),
          Math.round(totalVolume * 10) / 10,
          typeof body.notes === 'string' ? body.notes.trim() : ''
        );

      const sessionId = Number(sRes.lastInsertRowid);

      const insSet = db.prepare(`
        INSERT INTO workout_sets (
          session_id, exercise_id, set_number, weight_kg, reps, rpe, rest_sec, status, set_type, is_pr, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
      `);

      for (const st of validSets) {
        const exId = Number(st.exercise_id);
        touchedExercises.add(exId);
        const setType = st.set_type === 'warmup' ? 'warmup' : 'normal';
        insSet.run(
          sessionId,
          exId,
          Number(st.set_number || 1),
          Math.round(Number(st.weight_kg) * 100) / 100,
          Number(st.reps),
          st.rpe !== undefined && st.rpe !== null ? Number(st.rpe) : null,
          Number(st.rest_sec || 90),
          st.status || 'completed',
          setType,
          typeof st.notes === 'string' ? st.notes.trim() : ''
        );
      }
    });

    tx();
    recalculatePersonalRecords(Array.from(touchedExercises));

    // Sync exercise_weight goals automatically if a higher weight was lifted
    const syncGoalsTx = db.transaction(() => {
      for (const exId of touchedExercises) {
        const pr = db
          .prepare('SELECT max_weight_kg FROM personal_records WHERE exercise_id = ?')
          .get(exId) as { max_weight_kg: number } | undefined;
        if (pr) {
          db.prepare(`
            UPDATE goals
            SET current_value = MAX(current_value, ?),
                status = CASE WHEN MAX(current_value, ?) >= target_value THEN 'completed' ELSE status END
            WHERE goal_type = 'exercise_weight' AND exercise_id = ? AND status = 'active'
          `).run(pr.max_weight_kg, pr.max_weight_kg, exId);
        }
      }
    });
    syncGoalsTx();

    return NextResponse.json(getBootstrapData(), { status: 201 });
  } catch (err) {
    console.error('Sessions POST error:', err);
    return NextResponse.json({ error: 'خطا در ثبت جلسه تمرین.' }, { status: 400 });
  }
}
