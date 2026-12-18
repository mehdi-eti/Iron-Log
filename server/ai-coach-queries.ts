import { getDb } from './db';
import { getProfile } from './queries';
import type {
  AiCoachState,
  AiExperienceDuration,
  AiFeedbackMessage,
  AiGeneratedProgramData,
  AiProfileInput,
  AiProgramVersion,
  ApprovedProgramRecord,
  MuscleGroup,
  UserProfile,
} from '@/types/ironlog';

const VALID_MUSCLES: MuscleGroup[] = [
  'سینه',
  'پشت',
  'سرشانه',
  'جلو بازو',
  'پشت بازو',
  'پا',
  'همسترینگ',
  'ساق',
  'شکم',
  'کاردیو',
];

function normalizeMuscle(raw: string): MuscleGroup {
  const trimmed = (raw || '').trim();
  if (VALID_MUSCLES.includes(trimmed as MuscleGroup)) {
    return trimmed as MuscleGroup;
  }
  const lower = trimmed.toLowerCase();
  if (lower.includes('سینه') || lower.includes('chest')) return 'سینه';
  if (lower.includes('پشت بازو') || lower.includes('tricep')) return 'پشت بازو';
  if (lower.includes('جلو بازو') || lower.includes('بازو') || lower.includes('bicep')) return 'جلو بازو';
  if (lower.includes('پشت') || lower.includes('زیربغل') || lower.includes('back') || lower.includes('lat')) return 'پشت';
  if (lower.includes('شانه') || lower.includes('سرشانه') || lower.includes('shoulder') || lower.includes('delt')) return 'سرشانه';
  if (lower.includes('همسترینگ') || lower.includes('hamstring') || lower.includes('باسن') || lower.includes('glute')) return 'همسترینگ';
  if (lower.includes('ساق') || lower.includes('calf')) return 'ساق';
  if (lower.includes('پا') || lower.includes('چهارسر') || lower.includes('quad') || lower.includes('leg')) return 'پا';
  if (lower.includes('شکم') || lower.includes('core') || lower.includes('abs')) return 'شکم';
  if (lower.includes('کاردیو') || lower.includes('هوازی') || lower.includes('cardio')) return 'کاردیو';
  return 'سینه';
}

export function buildDefaultAiProfile(userProfile: UserProfile): AiProfileInput {
  let exp: AiExperienceDuration = '6_to_12m';
  if (userProfile.experience_level === 'beginner') exp = 'beginner';
  else if (userProfile.experience_level === 'advanced') exp = '1_to_3y';

  return {
    age: userProfile.age ?? 26,
    gender: 'prefer_not_to_say',
    height_cm: userProfile.height_cm || 175,
    weight_kg: userProfile.weight_kg || 75,
    target_weight_kg: null,
    experience_duration: exp,
    days_per_week: Math.min(6, Math.max(2, userProfile.weekly_days || 4)),
    session_duration_min: 60,
    available_weekdays: ['شنبه', 'دوشنبه', 'چهارشنبه', 'پنج‌شنبه'],
    location: 'full_gym',
    basic_custom_note: '',

    primary_goal: 'افزایش حجم عضلانی (هایپرتروفی)',
    secondary_goals: ['بهبود قدرت بدنی'],
    goals_custom_note: '',

    had_structured_program: userProfile.experience_level === 'beginner' ? 'no' : 'yes',
    break_duration: 'وقفه نداشته‌ام / تمرین منظم',
    compound_familiarity:
      userProfile.experience_level === 'beginner'
        ? []
        : ['پرس سینه (Bench Press)', 'اسکات (Squat)'],
    training_style_preference: 'balanced',
    equipment_experience: ['دمبل', 'دستگاه و سیم‌کش'],
    history_custom_note: '',

    affected_areas: ['هیچکدام'],
    issue_types: [],
    avoid_movements: '',
    medical_flags: [],
    pain_custom_note: '',

    priority_muscles: [
      { muscle: 'سینه', level: 'high' },
      { muscle: 'پشت', level: 'high' },
    ],
    muscles_custom_note: '',

    liked_movements: '',
    disliked_movements: '',
    unavailable_equipment: '',
    weight_vs_reps_preference: 'moderate_hypertrophy',
    program_complexity: 'standard',
    preferences_custom_note: '',

    sleep_hours: '۷ تا ۸ ساعت',
    stress_level: 'moderate',
    daily_activity: 'moderate',
    cardio_days_per_week: 2,
    cardio_preference: 'تردمیل / پیاده‌روی سریع',
    lifestyle_custom_note: '',
  };
}

export function getSavedAiProfile(): AiProfileInput {
  const db = getDb();
  const baseProfile = getProfile();
  const defaults = buildDefaultAiProfile(baseProfile);
  const row = db.prepare('SELECT profile_json FROM ai_profiles WHERE id = 1').get() as
    | { profile_json: string }
    | undefined;
  if (!row) return defaults;

  try {
    const parsed = JSON.parse(row.profile_json) as Partial<AiProfileInput>;
    return { ...defaults, ...parsed };
  } catch {
    return defaults;
  }
}

export function saveAiProfile(input: Partial<AiProfileInput>): AiProfileInput {
  const db = getDb();
  const current = getSavedAiProfile();
  const merged: AiProfileInput = { ...current, ...input };
  db.prepare(
    `INSERT INTO ai_profiles (id, profile_json, updated_at)
     VALUES (1, ?, datetime('now'))
     ON CONFLICT(id) DO UPDATE SET
       profile_json = excluded.profile_json,
       updated_at = datetime('now')`
  ).run(JSON.stringify(merged));
  return merged;
}

export function getAiCoachState(): AiCoachState {
  const db = getDb();
  const aiProfile = getSavedAiProfile();

  const approvedPrograms = db
    .prepare(
      `SELECT id, generated_program_id, training_program_id, version_number, program_name, approved_at
       FROM approved_programs
       ORDER BY id DESC
       LIMIT 15`
    )
    .all() as ApprovedProgramRecord[];

  const activeReq = db
    .prepare(
      `SELECT id, status FROM ai_program_requests
       WHERE status IN ('draft', 'preview')
       ORDER BY id DESC LIMIT 1`
    )
    .get() as { id: number; status: 'draft' | 'preview' } | undefined;

  if (!activeReq) {
    return {
      aiProfile,
      activeRequestId: null,
      generatedProgramId: null,
      currentVersion: 0,
      status: 'draft',
      versions: [],
      messages: [],
      approvedPrograms,
    };
  }

  const genProg = db
    .prepare(
      `SELECT id, current_version, status
       FROM ai_generated_programs
       WHERE request_id = ?
       ORDER BY id DESC LIMIT 1`
    )
    .get(activeReq.id) as { id: number; current_version: number; status: 'preview' | 'approved' | 'cancelled' } | undefined;

  let versions: AiProgramVersion[] = [];
  if (genProg) {
    const rawVersions = db
      .prepare(
        `SELECT id, generated_program_id, version_number, program_json, change_summary, change_reason, safety_notes, created_at
         FROM ai_program_versions
         WHERE generated_program_id = ?
         ORDER BY version_number ASC`
      )
      .all(genProg.id) as {
      id: number;
      generated_program_id: number;
      version_number: number;
      program_json: string;
      change_summary: string;
      change_reason: string;
      safety_notes: string;
      created_at: string;
    }[];

    versions = rawVersions.map((v) => ({
      id: v.id,
      generated_program_id: v.generated_program_id,
      version_number: v.version_number,
      program_data: JSON.parse(v.program_json) as AiGeneratedProgramData,
      change_summary: v.change_summary,
      change_reason: v.change_reason,
      safety_notes: v.safety_notes,
      created_at: v.created_at,
    }));
  }

  const messages = db
    .prepare(
      `SELECT id, request_id, role, message_text, resulting_version_number, change_summary, created_at
       FROM ai_feedback_messages
       WHERE request_id = ?
       ORDER BY id ASC`
    )
    .all(activeReq.id) as AiFeedbackMessage[];

  return {
    aiProfile,
    activeRequestId: activeReq.id,
    generatedProgramId: genProg?.id ?? null,
    currentVersion: genProg?.current_version ?? 0,
    status: genProg && versions.length > 0 ? 'preview' : 'draft',
    versions,
    messages,
    approvedPrograms,
  };
}

export function createGeneratedProgramRecord(params: {
  profile: AiProfileInput;
  programData: AiGeneratedProgramData;
  assistantWelcome: string;
}): AiCoachState {
  const db = getDb();
  saveAiProfile(params.profile);

  const tx = db.transaction(() => {
    // Mark older unapproved previews as cancelled so one clean active flow remains
    db.prepare(
      `UPDATE ai_program_requests SET status = 'cancelled', updated_at = datetime('now')
       WHERE status IN ('draft', 'preview')`
    ).run();

    const reqRes = db
      .prepare(
        `INSERT INTO ai_program_requests (profile_snapshot_json, status)
         VALUES (?, 'preview')`
      )
      .run(JSON.stringify(params.profile));
    const requestId = Number(reqRes.lastInsertRowid);

    const genRes = db
      .prepare(
        `INSERT INTO ai_generated_programs (request_id, current_version, status)
         VALUES (?, 1, 'preview')`
      )
      .run(requestId);
    const genProgId = Number(genRes.lastInsertRowid);

    db.prepare(
      `INSERT INTO ai_program_versions (
        generated_program_id, version_number, program_json, change_summary, change_reason, safety_notes
      ) VALUES (?, 1, ?, ?, ?, ?)`
    ).run(
      genProgId,
      JSON.stringify(params.programData),
      'نسخه اولیه طراحی‌شده بر اساس پروفایل و اهداف شما',
      params.programData.split_rationale || '',
      params.programData.safety_warnings.join(' | ')
    );

    db.prepare(
      `INSERT INTO ai_feedback_messages (
        request_id, role, message_text, resulting_version_number, change_summary
      ) VALUES (?, 'assistant', ?, 1, 'نسخه ۱ آماده شد')`
    ).run(requestId, params.assistantWelcome);
  });

  tx();
  return getAiCoachState();
}

export function appendProgramModificationVersion(params: {
  requestId: number;
  generatedProgramId: number;
  userMessage: string;
  assistantReply: string;
  changeSummary: string;
  changeReason: string;
  safetyNotes: string;
  updatedProgram: AiGeneratedProgramData;
}): AiCoachState {
  const db = getDb();

  const tx = db.transaction(() => {
    const maxRow = db
      .prepare(
        `SELECT COALESCE(MAX(version_number), 0) as max_v
         FROM ai_program_versions WHERE generated_program_id = ?`
      )
      .get(params.generatedProgramId) as { max_v: number };

    const nextVersion = (maxRow?.max_v || 0) + 1;

    db.prepare(
      `INSERT INTO ai_feedback_messages (
        request_id, role, message_text, resulting_version_number, change_summary
      ) VALUES (?, 'user', ?, NULL, '')`
    ).run(params.requestId, params.userMessage);

    db.prepare(
      `INSERT INTO ai_program_versions (
        generated_program_id, version_number, program_json, change_summary, change_reason, safety_notes
      ) VALUES (?, ?, ?, ?, ?, ?)`
    ).run(
      params.generatedProgramId,
      nextVersion,
      JSON.stringify(params.updatedProgram),
      params.changeSummary,
      params.changeReason,
      params.safetyNotes
    );

    db.prepare(
      `UPDATE ai_generated_programs
       SET current_version = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(nextVersion, params.generatedProgramId);

    db.prepare(
      `INSERT INTO ai_feedback_messages (
        request_id, role, message_text, resulting_version_number, change_summary
      ) VALUES (?, 'assistant', ?, ?, ?)`
    ).run(params.requestId, params.assistantReply, nextVersion, params.changeSummary);
  });

  tx();
  return getAiCoachState();
}

export function setCurrentProgramVersion(generatedProgramId: number, targetVersion: number): AiCoachState {
  const db = getDb();
  const exists = db
    .prepare(
      `SELECT id FROM ai_program_versions WHERE generated_program_id = ? AND version_number = ?`
    )
    .get(generatedProgramId, targetVersion);

  if (!exists) {
    throw new Error('نسخه مورد نظر یافت نشد.');
  }

  db.prepare(
    `UPDATE ai_generated_programs
     SET current_version = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(targetVersion, generatedProgramId);

  return getAiCoachState();
}

export function cancelActiveAiDraft(): AiCoachState {
  const db = getDb();
  db.prepare(
    `UPDATE ai_program_requests
     SET status = 'cancelled', updated_at = datetime('now')
     WHERE status IN ('draft', 'preview')`
  ).run();
  db.prepare(
    `UPDATE ai_generated_programs
     SET status = 'cancelled', updated_at = datetime('now')
     WHERE status = 'preview'`
  ).run();
  return getAiCoachState();
}

export function approveAiProgramIntoLibrary(params: {
  generatedProgramId: number;
  versionNumber?: number;
  customName?: string;
  activate?: boolean;
}): { createdProgramId: number; state: AiCoachState } {
  const db = getDb();
  const gen = db
    .prepare('SELECT * FROM ai_generated_programs WHERE id = ?')
    .get(params.generatedProgramId) as
    | { id: number; request_id: number; current_version: number; status: string }
    | undefined;

  if (!gen) {
    throw new Error('برنامه پیشنهادی یافت نشد.');
  }

  const versionToSave = params.versionNumber ?? gen.current_version;
  const verRow = db
    .prepare(
      `SELECT program_json FROM ai_program_versions
       WHERE generated_program_id = ? AND version_number = ?`
    )
    .get(params.generatedProgramId, versionToSave) as { program_json: string } | undefined;

  if (!verRow) {
    throw new Error('نسخه انتخاب‌شده برنامه یافت نشد.');
  }

  const programData = JSON.parse(verRow.program_json) as AiGeneratedProgramData;
  const finalName = params.customName?.trim() || programData.program_name || 'برنامه هوشمند AI';
  const shouldActivate = params.activate !== false;

  let createdProgramId = 0;

  const tx = db.transaction(() => {
    if (shouldActivate) {
      db.prepare('UPDATE training_programs SET is_active = 0').run();
    }

    const validSystem = ['ppl', 'upper_lower', 'full_body', 'arnold', 'bro_split', 'custom'].includes(
      programData.system_type
    )
      ? programData.system_type
      : 'custom';
    const validGoal = ['hypertrophy', 'strength', 'cut', 'beginner', 'advanced', 'custom'].includes(
      programData.goal_type
    )
      ? programData.goal_type
      : 'custom';

    const pRes = db
      .prepare(
        `INSERT INTO training_programs (
          name, goal_type, system_type, days_per_week, description, is_active, version
        ) VALUES (?, ?, ?, ?, ?, ?, 1)`
      )
      .run(
        finalName,
        validGoal,
        validSystem,
        Math.max(1, Math.min(7, programData.days.length || programData.days_per_week || 3)),
        `${programData.goal_summary}\n${programData.split_rationale}`.trim(),
        shouldActivate ? 1 : 0
      );
    createdProgramId = Number(pRes.lastInsertRowid);

    const findByEn = db.prepare(
      'SELECT id FROM exercises WHERE LOWER(TRIM(name_en)) = LOWER(TRIM(?)) LIMIT 1'
    );
    const findByFa = db.prepare(
      'SELECT id FROM exercises WHERE TRIM(name_fa) = TRIM(?) LIMIT 1'
    );
    const findLikeFa = db.prepare(
      'SELECT id FROM exercises WHERE name_fa LIKE ? OR LOWER(name_en) LIKE ? LIMIT 1'
    );
    const insertCustomEx = db.prepare(
      `INSERT INTO exercises (
        name_fa, name_en, primary_muscle, secondary_muscles, movement_type, equipment, difficulty, form_tips, default_rest_sec, is_custom
      ) VALUES (?, ?, ?, '', ?, ?, 'intermediate', ?, ?, 1)`
    );

    const insDay = db.prepare(
      'INSERT INTO training_days (program_id, day_order, name, muscle_groups, notes) VALUES (?, ?, ?, ?, ?)'
    );
    const insPe = db.prepare(
      `INSERT INTO program_exercises (
        training_day_id, exercise_id, sort_order, target_sets, target_reps, intensity_type, intensity_value, rest_sec, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    programData.days.forEach((day, dIdx) => {
      const dayNotesParts = [day.warmup_notes, day.day_notes].filter((x) => x && x.trim());
      const dRes = insDay.run(
        createdProgramId,
        day.day_order || dIdx + 1,
        day.name || `روز ${dIdx + 1}`,
        day.focus_muscles || '',
        dayNotesParts.join(' | ')
      );
      const dayId = Number(dRes.lastInsertRowid);

      day.exercises.forEach((ex, eIdx) => {
        const cleanEn = (ex.name_en || '').trim();
        const cleanFa = (ex.name_fa || '').trim();

        let matched =
          (cleanEn ? (findByEn.get(cleanEn) as { id: number } | undefined) : undefined) ??
          (cleanFa ? (findByFa.get(cleanFa) as { id: number } | undefined) : undefined);

        if (!matched && (cleanFa || cleanEn)) {
          matched = findLikeFa.get(
            `%${cleanFa || '__none__'}%`,
            `%${(cleanEn || '__none__').toLowerCase()}%`
          ) as { id: number } | undefined;
        }

        let exerciseId: number;
        if (matched) {
          exerciseId = matched.id;
        } else {
          const mvType = ['compound', 'isolation', 'cardio', 'core'].includes(ex.movement_type)
            ? ex.movement_type
            : 'compound';
          const exRes = insertCustomEx.run(
            cleanFa || cleanEn || 'حرکت سفارشی',
            cleanEn,
            normalizeMuscle(ex.primary_muscle),
            mvType,
            ex.equipment || 'باشگاهی',
            ex.form_tips || '',
            Math.max(20, Math.min(300, Number(ex.rest_sec) || 90))
          );
          exerciseId = Number(exRes.lastInsertRowid);
        }

        const intensityType = ['rpe', 'percent', 'rir'].includes(ex.intensity_type)
          ? ex.intensity_type
          : 'rpe';
        const noteFragments = [
          ex.initial_weight_guidance ? `وزنه پیشنهادی: ${ex.initial_weight_guidance}` : '',
          ex.notes || '',
        ].filter(Boolean);

        insPe.run(
          dayId,
          exerciseId,
          ex.order || eIdx + 1,
          Math.max(1, Math.min(12, Number(ex.sets) || 3)),
          (ex.rep_range || '8-12').trim(),
          intensityType,
          (ex.intensity_value || '8').trim(),
          Math.max(20, Math.min(360, Number(ex.rest_sec) || 90)),
          noteFragments.join(' — ')
        );
      });
    });

    db.prepare(
      `INSERT INTO approved_programs (
        generated_program_id, training_program_id, version_number, program_name
      ) VALUES (?, ?, ?, ?)`
    ).run(params.generatedProgramId, createdProgramId, versionToSave, finalName);

    db.prepare(
      `UPDATE ai_generated_programs SET status = 'approved', updated_at = datetime('now') WHERE id = ?`
    ).run(params.generatedProgramId);
    db.prepare(
      `UPDATE ai_program_requests SET status = 'approved', updated_at = datetime('now') WHERE id = ?`
    ).run(gen.request_id);
  });

  tx();
  return {
    createdProgramId,
    state: getAiCoachState(),
  };
}
