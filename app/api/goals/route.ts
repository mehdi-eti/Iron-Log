import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { getBootstrapData } from '@/server/queries';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const db = getDb();

    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (!title) {
      return NextResponse.json({ error: 'عنوان هدف الزامی است.' }, { status: 400 });
    }

    const currentValue = Number(body.current_value || 0);
    const targetValue = Number(body.target_value || 0);
    if (targetValue <= 0) {
      return NextResponse.json({ error: 'مقدار هدف باید بزرگتر از صفر باشد.' }, { status: 400 });
    }

    db.prepare(`
      INSERT INTO goals (title, goal_type, exercise_id, current_value, target_value, unit, deadline, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      title,
      body.goal_type || 'exercise_weight',
      body.exercise_id ? Number(body.exercise_id) : null,
      currentValue,
      targetValue,
      typeof body.unit === 'string' && body.unit.trim() ? body.unit.trim() : 'kg',
      body.deadline || null,
      currentValue >= targetValue ? 'completed' : 'active'
    );

    return NextResponse.json(getBootstrapData(), { status: 201 });
  } catch (err) {
    console.error('Goals POST error:', err);
    return NextResponse.json({ error: 'خطا در ثبت هدف.' }, { status: 400 });
  }
}
