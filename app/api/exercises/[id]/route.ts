import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { getBootstrapData, getExerciseInsight } from '@/server/queries';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const exerciseId = Number(id);
    const db = getDb();

    const insight = getExerciseInsight(exerciseId);
    const pr = db.prepare('SELECT * FROM personal_records WHERE exercise_id = ?').get(exerciseId) ?? null;

    const history = db
      .prepare(`
        SELECT s.id as session_id, s.session_date, s.day_name,
               ws.id as set_id, ws.set_number, ws.weight_kg, ws.reps, ws.rpe, ws.status, ws.is_pr
        FROM workout_sets ws
        JOIN workout_sessions s ON s.id = ws.session_id
        WHERE ws.exercise_id = ?
        ORDER BY s.session_date DESC, ws.session_id DESC, ws.set_number ASC
        LIMIT 120
      `)
      .all(exerciseId);

    return NextResponse.json({ insight, pr, history });
  } catch (err) {
    console.error('Exercise detail GET error:', err);
    return NextResponse.json({ error: 'خطا در دریافت تاریخچه حرکت.' }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const exerciseId = Number(id);
    const body = await req.json();
    const db = getDb();

    const existing = db.prepare('SELECT * FROM exercises WHERE id = ?').get(exerciseId) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      return NextResponse.json({ error: 'حرکت پیدا نشد.' }, { status: 404 });
    }

    db.prepare(`
      UPDATE exercises SET
        name_fa = ?, name_en = ?, primary_muscle = ?, secondary_muscles = ?,
        movement_type = ?, equipment = ?, difficulty = ?, form_tips = ?, default_rest_sec = ?
      WHERE id = ?
    `).run(
      typeof body.name_fa === 'string' && body.name_fa.trim() ? body.name_fa.trim() : existing.name_fa,
      typeof body.name_en === 'string' ? body.name_en.trim() : existing.name_en,
      body.primary_muscle ?? existing.primary_muscle,
      typeof body.secondary_muscles === 'string' ? body.secondary_muscles.trim() : existing.secondary_muscles,
      body.movement_type ?? existing.movement_type,
      typeof body.equipment === 'string' ? body.equipment.trim() : existing.equipment,
      body.difficulty ?? existing.difficulty,
      typeof body.form_tips === 'string' ? body.form_tips.trim() : existing.form_tips,
      body.default_rest_sec ? Number(body.default_rest_sec) : existing.default_rest_sec,
      exerciseId
    );

    return NextResponse.json(getBootstrapData());
  } catch (err) {
    console.error('Exercises PUT error:', err);
    return NextResponse.json({ error: 'خطا در ویرایش حرکت.' }, { status: 400 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const exerciseId = Number(id);
    const db = getDb();

    const ex = db.prepare('SELECT is_custom FROM exercises WHERE id = ?').get(exerciseId) as
      | { is_custom: number }
      | undefined;

    if (!ex) {
      return NextResponse.json({ error: 'حرکت پیدا نشد.' }, { status: 404 });
    }
    if (!ex.is_custom) {
      return NextResponse.json(
        { error: 'حرکات پیش‌فرض کتابخانه قابل حذف نیستند؛ می‌توانید حرکت‌های شخصی خود را حذف کنید.' },
        { status: 400 }
      );
    }

    db.prepare('DELETE FROM exercises WHERE id = ?').run(exerciseId);
    return NextResponse.json(getBootstrapData());
  } catch (err) {
    console.error('Exercises DELETE error:', err);
    return NextResponse.json({ error: 'خطا در حذف حرکت.' }, { status: 400 });
  }
}
