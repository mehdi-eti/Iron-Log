import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { getBootstrapData } from '@/server/queries';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const programId = Number(id);
    const body = await req.json();
    const db = getDb();

    const prog = db.prepare('SELECT id FROM training_programs WHERE id = ?').get(programId);
    if (!prog) {
      return NextResponse.json({ error: 'برنامه پیدا نشد.' }, { status: 404 });
    }

    const maxOrder = db
      .prepare('SELECT COALESCE(MAX(day_order), 0) as m FROM training_days WHERE program_id = ?')
      .get(programId) as { m: number };

    const tx = db.transaction(() => {
      if (body.copyFromDayId) {
        const srcDayId = Number(body.copyFromDayId);
        const srcDay = db.prepare('SELECT * FROM training_days WHERE id = ?').get(srcDayId) as
          | { name: string; muscle_groups: string; notes: string }
          | undefined;
        if (!srcDay) throw new Error('روز مبدأ پیدا نشد');

        const dRes = db
          .prepare('INSERT INTO training_days (program_id, day_order, name, muscle_groups, notes) VALUES (?, ?, ?, ?, ?)')
          .run(programId, maxOrder.m + 1, `${srcDay.name} (کپی)`, srcDay.muscle_groups, srcDay.notes);
        const newDayId = Number(dRes.lastInsertRowid);

        const exs = db
          .prepare('SELECT * FROM program_exercises WHERE training_day_id = ? ORDER BY sort_order ASC')
          .all(srcDayId) as {
          exercise_id: number;
          sort_order: number;
          target_sets: number;
          target_reps: string;
          intensity_type: string;
          intensity_value: string;
          rest_sec: number;
          notes: string;
        }[];

        const insPe = db.prepare(
          `INSERT INTO program_exercises (training_day_id, exercise_id, sort_order, target_sets, target_reps, intensity_type, intensity_value, rest_sec, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        );
        for (const e of exs) {
          insPe.run(
            newDayId,
            e.exercise_id,
            e.sort_order,
            e.target_sets,
            e.target_reps,
            e.intensity_type,
            e.intensity_value,
            e.rest_sec,
            e.notes
          );
        }
      } else {
        const dayName = typeof body.name === 'string' && body.name.trim() ? body.name.trim() : `روز تمرین ${maxOrder.m + 1}`;
        db.prepare('INSERT INTO training_days (program_id, day_order, name, muscle_groups, notes) VALUES (?, ?, ?, ?, ?)')
          .run(programId, maxOrder.m + 1, dayName, body.muscle_groups ?? 'دلخواه', body.notes ?? '');
      }

      const dayCount = db.prepare('SELECT COUNT(*) as c FROM training_days WHERE program_id = ?').get(programId) as { c: number };
      db.prepare('UPDATE training_programs SET days_per_week = ?, updated_at = datetime(\'now\') WHERE id = ?').run(
        dayCount.c,
        programId
      );
    });

    tx();
    return NextResponse.json(getBootstrapData(), { status: 201 });
  } catch (err) {
    console.error('Program days POST error:', err);
    return NextResponse.json({ error: 'خطا در افزودن روز تمرین.' }, { status: 400 });
  }
}
