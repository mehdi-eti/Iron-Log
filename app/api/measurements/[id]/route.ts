import fs from 'node:fs';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { getBootstrapData } from '@/server/queries';

const UPLOAD_DIR = path.resolve(process.env.IRONLOG_DATA_DIR || path.join(process.cwd(), 'data'), 'uploads', 'measurements');
const PHOTO_URL_PREFIX = '/api/measurements/photo/';

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const measurementId = Number(id);
    const db = getDb();

    const row = db
      .prepare('SELECT photo_data FROM body_measurements WHERE id = ?')
      .get(measurementId) as { photo_data: string | null } | undefined;

    if (row?.photo_data && row.photo_data.startsWith(PHOTO_URL_PREFIX)) {
      const filename = row.photo_data.slice(PHOTO_URL_PREFIX.length);
      if (/^[a-zA-Z0-9_-]{8,80}\.(jpg|jpeg|png|webp)$/.test(filename)) {
        const resolved = path.resolve(UPLOAD_DIR, filename);
        if (resolved.startsWith(UPLOAD_DIR + path.sep) && fs.existsSync(resolved)) {
          fs.unlinkSync(resolved);
        }
      }
    }

    db.prepare('DELETE FROM body_measurements WHERE id = ?').run(measurementId);
    return NextResponse.json(getBootstrapData());
  } catch (err) {
    console.error('Measurements DELETE error:', err);
    return NextResponse.json({ error: 'خطا در حذف اندازه‌گیری.' }, { status: 400 });
  }
}
