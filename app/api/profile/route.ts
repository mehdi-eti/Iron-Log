import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { getBootstrapData } from '@/server/queries';
import type { ProgramSystemType } from '@/types/ironlog';

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const db = getDb();

    const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim().slice(0, 60) : undefined;
    const age = body.age !== undefined ? (body.age === null ? null : Math.max(12, Math.min(99, Number(body.age)))) : undefined;
    const weightKg = body.weight_kg !== undefined ? Math.max(25, Math.min(350, Number(body.weight_kg))) : undefined;
    const heightCm = body.height_cm !== undefined ? Math.max(100, Math.min(240, Number(body.height_cm))) : undefined;
    const weeklyDays = body.weekly_days !== undefined ? Math.max(1, Math.min(7, Number(body.weekly_days))) : undefined;
    const defaultRest = body.default_rest_sec !== undefined ? Math.max(15, Math.min(600, Number(body.default_rest_sec))) : undefined;

    const current = db.prepare('SELECT * FROM profile WHERE id = 1').get() as Record<string, unknown>;

    const nextSystem: ProgramSystemType = body.preferred_system ?? (current.preferred_system as ProgramSystemType);
    const nextDays = weeklyDays ?? (current.weekly_days as number);

    db.prepare(`
      UPDATE profile SET
        name = ?,
        age = ?,
        weight_kg = ?,
        height_cm = ?,
        experience_level = ?,
        weekly_days = ?,
        preferred_system = ?,
        unit = ?,
        number_locale = ?,
        calendar_type = ?,
        theme = ?,
        accent = ?,
        default_rest_sec = ?,
        sound_enabled = ?,
        haptic_enabled = ?,
        onboarded = ?,
        updated_at = datetime('now')
      WHERE id = 1
    `).run(
      name ?? current.name,
      age !== undefined ? age : current.age,
      weightKg ?? current.weight_kg,
      heightCm ?? current.height_cm,
      body.experience_level ?? current.experience_level,
      nextDays,
      nextSystem,
      body.unit ?? current.unit,
      body.number_locale ?? current.number_locale,
      body.calendar_type ?? current.calendar_type,
      body.theme ?? current.theme,
      body.accent ?? current.accent,
      defaultRest ?? current.default_rest_sec,
      body.sound_enabled !== undefined ? (body.sound_enabled ? 1 : 0) : current.sound_enabled,
      body.haptic_enabled !== undefined ? (body.haptic_enabled ? 1 : 0) : current.haptic_enabled,
      body.onboarded !== undefined ? (body.onboarded ? 1 : 0) : current.onboarded
    );

    return NextResponse.json(getBootstrapData());
  } catch (err) {
    console.error('Profile PUT error:', err);
    return NextResponse.json({ error: 'خطا در ذخیره تنظیمات پروفایل.' }, { status: 400 });
  }
}
