import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { getBootstrapData } from '@/server/queries';

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const db = getDb();
    db.prepare('DELETE FROM notes WHERE id = ?').run(Number(id));
    return NextResponse.json(getBootstrapData());
  } catch (err) {
    console.error('Notes DELETE error:', err);
    return NextResponse.json({ error: 'خطا در حذف نوت.' }, { status: 400 });
  }
}
