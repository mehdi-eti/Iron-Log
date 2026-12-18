import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { getAllExercises, getBootstrapData } from '@/server/queries';

export async function GET() {
  try {
    return NextResponse.json({ exercises: getAllExercises() });
  } catch (err) {
    console.error('Exercises GET error:', err);
    return NextResponse.json({ error: 'خطا در دریافت لیست حرکات.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const db = getDb();

    const nameFa = typeof body.name_fa === 'string' ? body.name_fa.trim() : '';
    if (!nameFa) {
      return NextResponse.json({ error: 'نام فارسی حرکت الزامی است.' }, { status: 400 });
    }

    db.prepare(`
      INSERT INTO exercises (
        name_fa, name_en, primary_muscle, secondary_muscles, movement_type,
        equipment, difficulty, form_tips, default_rest_sec, is_custom
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `).run(
      nameFa,
      typeof body.name_en === 'string' ? body.name_en.trim() : '',
      body.primary_muscle || 'سینه',
      typeof body.secondary_muscles === 'string' ? body.secondary_muscles.trim() : '',
      body.movement_type || 'compound',
      typeof body.equipment === 'string' ? body.equipment.trim() : 'دلخواه',
      body.difficulty || 'intermediate',
      typeof body.form_tips === 'string' ? body.form_tips.trim() : '',
      Math.max(15, Math.min(600, Number(body.default_rest_sec || 90)))
    );

    return NextResponse.json(getBootstrapData(), { status: 201 });
  } catch (err) {
    console.error('Exercises POST error:', err);
    return NextResponse.json({ error: 'خطا در افزودن حرکت جدید.' }, { status: 400 });
  }
}
