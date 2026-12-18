import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { getBootstrapData } from '@/server/queries';

export async function POST(req: NextRequest) {
  try {
    const payload = await req.json();
    if (!payload || typeof payload !== 'object' || !payload.tables) {
      return NextResponse.json({ error: 'فرمت فایل پشتیبان معتبر نیست.' }, { status: 400 });
    }

    const t = payload.tables as Record<string, Record<string, unknown>[]>;
    if (!Array.isArray(t.exercises) || !Array.isArray(t.training_programs)) {
      return NextResponse.json({ error: 'ساختار جداول در فایل پشتیبان ناقص است.' }, { status: 400 });
    }

    const db = getDb();

    const restoreTx = db.transaction(() => {
      db.pragma('foreign_keys = OFF');

      const tableOrder = [
        'notes',
        'body_measurements',
        'goals',
        'personal_records',
        'workout_sets',
        'workout_sessions',
        'program_exercises',
        'training_days',
        'training_programs',
        'exercises',
        'profile',
      ];
      for (const tbl of tableOrder) {
        db.prepare(`DELETE FROM ${tbl}`).run();
      }

      const insertRows = (tbl: string, rows: Record<string, unknown>[] | undefined) => {
        if (!Array.isArray(rows) || rows.length === 0) return;
        const cols = Object.keys(rows[0]);
        if (cols.length === 0) return;
        const placeholders = cols.map(() => '?').join(', ');
        const stmt = db.prepare(`INSERT INTO ${tbl} (${cols.join(', ')}) VALUES (${placeholders})`);
        for (const r of rows) {
          stmt.run(...cols.map((c) => r[c] ?? null));
        }
      };

      insertRows('profile', t.profile);
      insertRows('exercises', t.exercises);
      insertRows('training_programs', t.training_programs);
      insertRows('training_days', t.training_days);
      insertRows('program_exercises', t.program_exercises);
      insertRows('workout_sessions', t.workout_sessions);
      insertRows('workout_sets', t.workout_sets);
      insertRows('personal_records', t.personal_records);
      insertRows('goals', t.goals);
      insertRows('body_measurements', t.body_measurements);
      insertRows('notes', t.notes);

      db.pragma('foreign_keys = ON');
    });

    restoreTx();
    return NextResponse.json(getBootstrapData());
  } catch (err) {
    console.error('Import error:', err);
    return NextResponse.json(
      { error: 'بازیابی فایل پشتیبان ناموفق بود؛ داده‌های فعلی دست‌نخورده باقی ماندند.' },
      { status: 400 }
    );
  }
}
