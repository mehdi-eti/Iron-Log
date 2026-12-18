import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { getBootstrapData } from '@/server/queries';

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const programId = Number(id);
    const body = await req.json();
    const db = getDb();

    const existing = db.prepare('SELECT * FROM training_programs WHERE id = ?').get(programId) as
      | { id: number; name: string; goal_type: string; description: string; is_active: number }
      | undefined;

    if (!existing) {
      return NextResponse.json({ error: 'برنامه پیدا نشد.' }, { status: 404 });
    }

    const tx = db.transaction(() => {
      if (body.is_active === true) {
        db.prepare('UPDATE training_programs SET is_active = 0').run();
      }
      db.prepare(`
        UPDATE training_programs
        SET name = ?, goal_type = ?, description = ?, is_active = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(
        typeof body.name === 'string' && body.name.trim() ? body.name.trim() : existing.name,
        body.goal_type ?? existing.goal_type,
        typeof body.description === 'string' ? body.description : existing.description,
        body.is_active !== undefined ? (body.is_active ? 1 : 0) : existing.is_active,
        programId
      );
    });

    tx();
    return NextResponse.json(getBootstrapData());
  } catch (err) {
    console.error('Programs PUT error:', err);
    return NextResponse.json({ error: 'خطا در ویرایش برنامه.' }, { status: 400 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const programId = Number(id);
    const db = getDb();

    const count = db.prepare('SELECT COUNT(*) as c FROM training_programs').get() as { c: number };
    if (count.c <= 1) {
      return NextResponse.json({ error: 'حداقل یک برنامه باید در سیستم باقی بماند.' }, { status: 400 });
    }

    const target = db.prepare('SELECT is_active FROM training_programs WHERE id = ?').get(programId) as
      | { is_active: number }
      | undefined;
    if (!target) {
      return NextResponse.json({ error: 'برنامه پیدا نشد.' }, { status: 404 });
    }

    db.prepare('DELETE FROM training_programs WHERE id = ?').run(programId);

    if (target.is_active) {
      const first = db.prepare('SELECT id FROM training_programs ORDER BY id ASC LIMIT 1').get() as
        | { id: number }
        | undefined;
      if (first) {
        db.prepare('UPDATE training_programs SET is_active = 1 WHERE id = ?').run(first.id);
      }
    }

    return NextResponse.json(getBootstrapData());
  } catch (err) {
    console.error('Programs DELETE error:', err);
    return NextResponse.json({ error: 'خطا در حذف برنامه.' }, { status: 400 });
  }
}
