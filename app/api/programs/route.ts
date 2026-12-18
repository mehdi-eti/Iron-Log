import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/server/db';
import { getBootstrapData } from '@/server/queries';
import { buildGeneratedDaysForSystem } from '@/server/seed';
import type { ProgramGoalType, ProgramSystemType } from '@/types/ironlog';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const db = getDb();

    // Clone existing program as new version
    if (body.cloneFromProgramId) {
      const sourceId = Number(body.cloneFromProgramId);
      const source = db.prepare('SELECT * FROM training_programs WHERE id = ?').get(sourceId) as
        | {
            id: number;
            name: string;
            goal_type: string;
            system_type: string;
            days_per_week: number;
            description: string;
            version: number;
          }
        | undefined;
      if (!source) {
        return NextResponse.json({ error: 'برنامه مبدأ پیدا نشد.' }, { status: 404 });
      }

      const tx = db.transaction(() => {
        const nextVer = (source.version || 1) + 1;
        const pRes = db
          .prepare(
            `INSERT INTO training_programs (name, goal_type, system_type, days_per_week, description, is_active, version)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            body.name?.trim() || `${source.name} (نسخه ${nextVer})`,
            source.goal_type,
            source.system_type,
            source.days_per_week,
            source.description,
            body.activate ? 1 : 0,
            nextVer
          );
        const newProgId = Number(pRes.lastInsertRowid);
        if (body.activate) {
          db.prepare('UPDATE training_programs SET is_active = 0 WHERE id != ?').run(newProgId);
        }

        const srcDays = db
          .prepare('SELECT * FROM training_days WHERE program_id = ? ORDER BY day_order ASC')
          .all(sourceId) as { id: number; day_order: number; name: string; muscle_groups: string; notes: string }[];

        const insDay = db.prepare(
          'INSERT INTO training_days (program_id, day_order, name, muscle_groups, notes) VALUES (?, ?, ?, ?, ?)'
        );
        const getPe = db.prepare(
          'SELECT * FROM program_exercises WHERE training_day_id = ? ORDER BY sort_order ASC'
        );
        const insPe = db.prepare(
          `INSERT INTO program_exercises (training_day_id, exercise_id, sort_order, target_sets, target_reps, intensity_type, intensity_value, rest_sec, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        );

        for (const d of srcDays) {
          const dRes = insDay.run(newProgId, d.day_order, d.name, d.muscle_groups, d.notes);
          const newDayId = Number(dRes.lastInsertRowid);
          const exRows = getPe.all(d.id) as {
            exercise_id: number;
            sort_order: number;
            target_sets: number;
            target_reps: string;
            intensity_type: string;
            intensity_value: string;
            rest_sec: number;
            notes: string;
          }[];
          for (const ex of exRows) {
            insPe.run(
              newDayId,
              ex.exercise_id,
              ex.sort_order,
              ex.target_sets,
              ex.target_reps,
              ex.intensity_type,
              ex.intensity_value,
              ex.rest_sec,
              ex.notes
            );
          }
        }
      });

      tx();
      return NextResponse.json(getBootstrapData(), { status: 201 });
    }

    const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim() : 'برنامه تمرینی جدید';
    const systemType: ProgramSystemType = body.system_type ?? 'custom';
    const goalType: ProgramGoalType = body.goal_type ?? 'hypertrophy';
    const customDaysInput = Array.isArray(body.days)
      ? (body.days as { name?: string; muscle_groups?: string; notes?: string }[])
      : null;
    const daysPerWeek = customDaysInput && customDaysInput.length > 0
      ? Math.max(1, Math.min(7, customDaysInput.length))
      : Math.max(1, Math.min(7, Number(body.days_per_week || 3)));
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    const activate = body.is_active !== false;

    const tx = db.transaction(() => {
      if (activate) {
        db.prepare('UPDATE training_programs SET is_active = 0').run();
      }
      const pRes = db
        .prepare(
          `INSERT INTO training_programs (name, goal_type, system_type, days_per_week, description, is_active, version)
           VALUES (?, ?, ?, ?, ?, ?, 1)`
        )
        .run(name, goalType, systemType, daysPerWeek, description, activate ? 1 : 0);

      const programId = Number(pRes.lastInsertRowid);
      const insDay = db.prepare(
        'INSERT INTO training_days (program_id, day_order, name, muscle_groups, notes) VALUES (?, ?, ?, ?, ?)'
      );

      if (customDaysInput && customDaysInput.length > 0) {
        customDaysInput.forEach((d, idx) => {
          insDay.run(
            programId,
            idx + 1,
            d.name?.trim() || `روز تمرین ${idx + 1}`,
            d.muscle_groups?.trim() || 'سفارشی',
            d.notes?.trim() || ''
          );
        });
      } else {
        const daysSpec = buildGeneratedDaysForSystem('custom', daysPerWeek);
        daysSpec.forEach((d, idx) => {
          insDay.run(programId, idx + 1, d.name, d.muscle_groups, d.notes);
        });
      }
    });

    tx();
    return NextResponse.json(getBootstrapData(), { status: 201 });
  } catch (err) {
    console.error('Programs POST error:', err);
    return NextResponse.json({ error: 'خطا در ایجاد برنامه تمرینی.' }, { status: 400 });
  }
}
