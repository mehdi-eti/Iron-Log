import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { getBootstrapData } from '@/server/queries';

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const goalId = Number(id);
    const body = await req.json();
    const db = getDb();

    const existing = db.prepare('SELECT * FROM goals WHERE id = ?').get(goalId) as
      | {
          title: string;
          current_value: number;
          target_value: number;
          unit: string;
          deadline: string | null;
          status: string;
        }
      | undefined;

    if (!existing) {
      return NextResponse.json({ error: 'هدف پیدا نشد.' }, { status: 404 });
    }

    const cur = body.current_value !== undefined ? Number(body.current_value) : existing.current_value;
    const tgt = body.target_value !== undefined ? Number(body.target_value) : existing.target_value;
    const status = body.status ?? (cur >= tgt ? 'completed' : existing.status);

    db.prepare(`
      UPDATE goals SET title = ?, current_value = ?, target_value = ?, unit = ?, deadline = ?, status = ?
      WHERE id = ?
    `).run(
      typeof body.title === 'string' && body.title.trim() ? body.title.trim() : existing.title,
      cur,
      tgt,
      body.unit ?? existing.unit,
      body.deadline !== undefined ? body.deadline : existing.deadline,
      status,
      goalId
    );

    return NextResponse.json(getBootstrapData());
  } catch (err) {
    console.error('Goals PUT error:', err);
    return NextResponse.json({ error: 'خطا در به‌روزرسانی هدف.' }, { status: 400 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const goalId = Number(id);
    const db = getDb();
    db.prepare('DELETE FROM goals WHERE id = ?').run(goalId);
    return NextResponse.json(getBootstrapData());
  } catch (err) {
    console.error('Goals DELETE error:', err);
    return NextResponse.json({ error: 'خطا در حذف هدف.' }, { status: 400 });
  }
}
