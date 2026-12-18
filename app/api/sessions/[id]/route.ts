import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { getBootstrapData, recalculatePersonalRecords } from '@/server/queries';

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const sessionId = Number(id);
    const body = await req.json();
    const db = getDb();

    const existing = db.prepare('SELECT * FROM workout_sessions WHERE id = ?').get(sessionId) as
      | { id: number; day_name: string; session_date: string; duration_min: number; notes: string }
      | undefined;

    if (!existing) {
      return NextResponse.json({ error: 'جلسه تمرین پیدا نشد.' }, { status: 404 });
    }

    const oldExIds = (
      db.prepare('SELECT DISTINCT exercise_id FROM workout_sets WHERE session_id = ?').all(sessionId) as {
        exercise_id: number;
      }[]
    ).map((r) => r.exercise_id);

    const touched = new Set<number>(oldExIds);

    const tx = db.transaction(() => {
      let totalVol: number | null = null;
      if (Array.isArray(body.sets)) {
        const validSets = body.sets.filter(
          (s: { exercise_id: number; reps: number; weight_kg: number }) =>
            Number(s.exercise_id) > 0 && Number(s.reps) > 0 && Number(s.weight_kg) >= 0
        );
        db.prepare('DELETE FROM workout_sets WHERE session_id = ?').run(sessionId);
        const ins = db.prepare(`
          INSERT INTO workout_sets (
            session_id, exercise_id, set_number, weight_kg, reps, rpe, rest_sec, status, set_type, is_pr, notes
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
        `);

        let vol = 0;
        for (const st of validSets) {
          const exId = Number(st.exercise_id);
          touched.add(exId);
          const w = Math.round(Number(st.weight_kg) * 100) / 100;
          const r = Number(st.reps);
          const setType = st.set_type === 'warmup' ? 'warmup' : 'normal';
          if (setType !== 'warmup') {
            vol += w * r;
          }
          ins.run(
            sessionId,
            exId,
            Number(st.set_number || 1),
            w,
            r,
            st.rpe !== undefined && st.rpe !== null ? Number(st.rpe) : null,
            Number(st.rest_sec || 90),
            st.status || 'completed',
            setType,
            typeof st.notes === 'string' ? st.notes.trim() : ''
          );
        }
        totalVol = Math.round(vol * 10) / 10;
      }

      db.prepare(`
        UPDATE workout_sessions
        SET day_name = ?, session_date = ?, duration_min = ?, notes = ?,
            total_volume_kg = COALESCE(?, total_volume_kg)
        WHERE id = ?
      `).run(
        typeof body.day_name === 'string' && body.day_name.trim() ? body.day_name.trim() : existing.day_name,
        typeof body.session_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.session_date)
          ? body.session_date
          : existing.session_date,
        body.duration_min ? Number(body.duration_min) : existing.duration_min,
        typeof body.notes === 'string' ? body.notes.trim() : existing.notes,
        totalVol,
        sessionId
      );
    });

    tx();
    recalculatePersonalRecords(Array.from(touched));

    return NextResponse.json(getBootstrapData());
  } catch (err) {
    console.error('Sessions PUT error:', err);
    return NextResponse.json({ error: 'خطا در ویرایش جلسه.' }, { status: 400 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const sessionId = Number(id);
    const db = getDb();

    const touched = (
      db.prepare('SELECT DISTINCT exercise_id FROM workout_sets WHERE session_id = ?').all(sessionId) as {
        exercise_id: number;
      }[]
    ).map((r) => r.exercise_id);

    const res = db.prepare('DELETE FROM workout_sessions WHERE id = ?').run(sessionId);
    if (res.changes === 0) {
      return NextResponse.json({ error: 'جلسه تمرین پیدا نشد.' }, { status: 404 });
    }

    if (touched.length > 0) {
      recalculatePersonalRecords(touched);
    }

    return NextResponse.json(getBootstrapData());
  } catch (err) {
    console.error('Sessions DELETE error:', err);
    return NextResponse.json({ error: 'خطا در حذف جلسه.' }, { status: 400 });
  }
}
