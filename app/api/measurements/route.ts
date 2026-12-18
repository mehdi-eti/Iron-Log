import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { getBootstrapData } from '@/server/queries';
import { getTodayISO } from '@/lib/jalali';

const UPLOAD_DIR = path.resolve(process.env.IRONLOG_DATA_DIR || path.join(process.cwd(), 'data'), 'uploads', 'measurements');
const MAX_PHOTO_BYTES = 900 * 1024;

function savePhotoDataToFile(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const match = raw.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;

  const rawExt = match[1].toLowerCase();
  const ext = rawExt === 'jpeg' ? 'jpg' : rawExt;
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > MAX_PHOTO_BYTES) return null;

  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const filename = `${crypto.randomUUID()}.${ext}`;
  const targetPath = path.resolve(UPLOAD_DIR, filename);
  if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) return null;

  fs.writeFileSync(targetPath, buffer);
  return `/api/measurements/photo/${filename}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const db = getDb();

    const recordedAt =
      typeof body.recorded_at === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.recorded_at)
        ? body.recorded_at
        : getTodayISO();

    const numOrNull = (val: unknown) =>
      val === undefined || val === null || val === '' ? null : Number(val);

    const weightKg = numOrNull(body.weight_kg);
    const savedPhotoPath = savePhotoDataToFile(body.photo_data);

    db.prepare(`
      INSERT INTO body_measurements (
        recorded_at, weight_kg, body_fat_pct, chest_cm, arm_cm,
        waist_cm, thigh_cm, calf_cm, neck_cm, photo_data, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      recordedAt,
      weightKg,
      numOrNull(body.body_fat_pct),
      numOrNull(body.chest_cm),
      numOrNull(body.arm_cm),
      numOrNull(body.waist_cm),
      numOrNull(body.thigh_cm),
      numOrNull(body.calf_cm),
      numOrNull(body.neck_cm),
      savedPhotoPath,
      typeof body.notes === 'string' ? body.notes.trim() : ''
    );

    if (weightKg && weightKg > 25) {
      db.prepare("UPDATE profile SET weight_kg = ?, updated_at = datetime('now') WHERE id = 1").run(
        weightKg
      );
    }

    return NextResponse.json(getBootstrapData(), { status: 201 });
  } catch (err) {
    console.error('Measurements POST error:', err);
    return NextResponse.json({ error: 'خطا در ثبت اندازه‌گیری بدن.' }, { status: 400 });
  }
}
