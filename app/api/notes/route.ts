import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { getBootstrapData } from '@/server/queries';
import { getTodayISO } from '@/lib/jalali';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const db = getDb();

    const content = typeof body.content === 'string' ? body.content.trim() : '';
    if (!content) {
      return NextResponse.json({ error: 'محتوای نوت نمی‌تواند خالی باشد.' }, { status: 400 });
    }

    db.prepare(`
      INSERT INTO notes (training_day_id, session_id, title, content, note_date, parsed_status)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      body.training_day_id ? Number(body.training_day_id) : null,
      body.session_id ? Number(body.session_id) : null,
      typeof body.title === 'string' && body.title.trim() ? body.title.trim() : 'نوت تمرین',
      content,
      typeof body.note_date === 'string' ? body.note_date : getTodayISO(),
      body.parsed_status || 'generated'
    );

    return NextResponse.json(getBootstrapData(), { status: 201 });
  } catch (err) {
    console.error('Notes POST error:', err);
    return NextResponse.json({ error: 'خطا در ذخیره نوت.' }, { status: 400 });
  }
}
