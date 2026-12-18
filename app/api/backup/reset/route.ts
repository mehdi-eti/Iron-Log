import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { ensureSeedData } from '@/server/seed';
import { getBootstrapData } from '@/server/queries';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (body.confirm !== 'RESET_IRONLOG') {
      return NextResponse.json({ error: 'تأییدیه بازنشانی دریافت نشد.' }, { status: 400 });
    }

    const db = getDb();
    const tx = db.transaction(() => {
      db.prepare('DELETE FROM notes').run();
      db.prepare('DELETE FROM body_measurements').run();
      db.prepare('DELETE FROM goals').run();
      db.prepare('DELETE FROM personal_records').run();
      db.prepare('DELETE FROM workout_sets').run();
      db.prepare('DELETE FROM workout_sessions').run();
      db.prepare('DELETE FROM program_exercises').run();
      db.prepare('DELETE FROM training_days').run();
      db.prepare('DELETE FROM training_programs').run();
      db.prepare('DELETE FROM exercises').run();
      db.prepare('DELETE FROM profile').run();
    });
    tx();
    ensureSeedData(db);

    return NextResponse.json(getBootstrapData());
  } catch (err) {
    console.error('Reset error:', err);
    return NextResponse.json({ error: 'خطا در بازنشانی داده‌ها.' }, { status: 500 });
  }
}
