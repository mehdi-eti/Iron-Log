import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { getBootstrapData } from '@/server/queries';

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const dayId = Number(id);
    const body = await req.json();
    const db = getDb();

    const day = db.prepare('SELECT * FROM training_days WHERE id = ?').get(dayId) as
      | { id: number; program_id: number; name: string; muscle_groups: string; notes: string }
      | undefined;

    if (!day) {
      return NextResponse.json({ error: 'روز تمرین پیدا نشد.' }, { status: 404 });
    }

    const tx = db.transaction(() => {
      db.prepare('UPDATE training_days SET name = ?, muscle_groups = ?, notes = ? WHERE id = ?').run(
        typeof body.name === 'string' && body.name.trim() ? body.name.trim() : day.name,
        typeof body.muscle_groups === 'string' ? body.muscle_groups : day.muscle_groups,
        typeof body.notes === 'string' ? body.notes : day.notes,
        dayId
      );

      if (Array.isArray(body.exercises)) {
        db.prepare('DELETE FROM program_exercises WHERE training_day_id = ?').run(dayId);
        const ins = db.prepare(`
          INSERT INTO program_exercises (
            training_day_id, exercise_id, sort_order, target_sets, target_reps,
            intensity_type, intensity_value, rest_sec, notes
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        body.exercises.forEach(
          (
            item: {
              exercise_id: number;
              target_sets?: number;
              target_reps?: string;
              intensity_type?: string;
              intensity_value?: string;
              rest_sec?: number;
              notes?: string;
            },
            idx: number
          ) => {
            ins.run(
              dayId,
              Number(item.exercise_id),
              idx + 1,
              Math.max(1, Math.min(20, Number(item.target_sets || 3))),
              String(item.target_reps || '8-12'),
              item.intensity_type || 'rpe',
              String(item.intensity_value || '8'),
              Math.max(15, Math.min(600, Number(item.rest_sec || 90))),
              String(item.notes || '')
            );
          }
        );
      }
    });

    tx();
    return NextResponse.json(getBootstrapData());
  } catch (err) {
    console.error('Days PUT error:', err);
    return NextResponse.json({ error: 'خطا در به‌روزرسانی روز تمرین.' }, { status: 400 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const dayId = Number(id);
    const db = getDb();

    const day = db.prepare('SELECT program_id FROM training_days WHERE id = ?').get(dayId) as
      | { program_id: number }
      | undefined;

    if (!day) {
      return NextResponse.json({ error: 'روز تمرین پیدا نشد.' }, { status: 404 });
    }

    const tx = db.transaction(() => {
      db.prepare('DELETE FROM training_days WHERE id = ?').run(dayId);
      const remaining = db
        .prepare('SELECT id FROM training_days WHERE program_id = ? ORDER BY day_order ASC')
        .all(day.program_id) as { id: number }[];
      const upd = db.prepare('UPDATE training_days SET day_order = ? WHERE id = ?');
      remaining.forEach((r, idx) => upd.run(idx + 1, r.id));
      db.prepare('UPDATE training_programs SET days_per_week = ? WHERE id = ?').run(
        Math.max(1, remaining.length),
        day.program_id
      );
    });

    tx();
    return NextResponse.json(getBootstrapData());
  } catch (err) {
    console.error('Days DELETE error:', err);
    return NextResponse.json({ error: 'خطا در حذف روز تمرین.' }, { status: 400 });
  }
}
