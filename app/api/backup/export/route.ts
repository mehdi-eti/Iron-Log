import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const format = req.nextUrl.searchParams.get('format') || 'json';
    const db = getDb();

    if (format === 'csv') {
      const rows = db
        .prepare(`
          SELECT s.session_date, s.day_name, s.duration_min,
                 e.name_fa, e.name_en, e.primary_muscle,
                 ws.set_number, ws.set_type, ws.weight_kg, ws.reps, ws.rpe, ws.status, ws.is_pr
          FROM workout_sets ws
          JOIN workout_sessions s ON s.id = ws.session_id
          JOIN exercises e ON e.id = ws.exercise_id
          ORDER BY s.session_date DESC, s.id DESC, ws.set_number ASC
        `)
        .all() as Record<string, unknown>[];

      const headers = [
        'session_date',
        'day_name',
        'duration_min',
        'exercise_fa',
        'exercise_en',
        'muscle',
        'set_number',
        'set_type',
        'weight_kg',
        'reps',
        'rpe',
        'status',
        'is_pr',
      ];
      const csvLines = [
        headers.join(','),
        ...rows.map((r) =>
          [
            r.session_date,
            `"${String(r.day_name ?? '').replace(/"/g, '""')}"`,
            r.duration_min,
            `"${String(r.name_fa ?? '').replace(/"/g, '""')}"`,
            `"${String(r.name_en ?? '').replace(/"/g, '""')}"`,
            `"${String(r.primary_muscle ?? '').replace(/"/g, '""')}"`,
            r.set_number,
            r.set_type || 'normal',
            r.weight_kg,
            r.reps,
            r.rpe ?? '',
            r.status,
            r.is_pr ? 'PR' : '',
          ].join(',')
        ),
      ];

      // Add UTF-8 BOM so Excel opens Persian text cleanly
      const csvContent = '\uFEFF' + csvLines.join('\n');
      return new NextResponse(csvContent, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="ironlog-history-${new Date().toISOString().slice(0, 10)}.csv"`,
        },
      });
    }

    const rawMeasurements = db.prepare('SELECT * FROM body_measurements').all() as {
      photo_data?: string | null;
      [key: string]: unknown;
    }[];
    const cleanMeasurements = rawMeasurements.map((m) =>
      typeof m.photo_data === 'string' && m.photo_data.startsWith('data:image/')
        ? { ...m, photo_data: null }
        : m
    );

    const dump = {
      exportedAt: new Date().toISOString(),
      app: 'IronLog',
      version: 1,
      tables: {
        profile: db.prepare('SELECT * FROM profile').all(),
        training_programs: db.prepare('SELECT * FROM training_programs').all(),
        training_days: db.prepare('SELECT * FROM training_days').all(),
        exercises: db.prepare('SELECT * FROM exercises').all(),
        program_exercises: db.prepare('SELECT * FROM program_exercises').all(),
        workout_sessions: db.prepare('SELECT * FROM workout_sessions').all(),
        workout_sets: db.prepare('SELECT * FROM workout_sets').all(),
        personal_records: db.prepare('SELECT * FROM personal_records').all(),
        goals: db.prepare('SELECT * FROM goals').all(),
        body_measurements: cleanMeasurements,
        notes: db.prepare('SELECT * FROM notes').all(),
      },
    };

    return new NextResponse(JSON.stringify(dump, null, 2), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="ironlog-backup-${new Date().toISOString().slice(0, 10)}.json"`,
      },
    });
  } catch (err) {
    console.error('Export error:', err);
    return NextResponse.json({ error: 'خطا در خروجی گرفتن از داده‌ها.' }, { status: 500 });
  }
}
