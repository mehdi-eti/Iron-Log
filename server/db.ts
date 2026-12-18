import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { ensureSeedData } from './seed';

const globalForDb = globalThis as unknown as {
  __ironlogDb?: Database.Database;
};

function initSchema(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      name TEXT NOT NULL DEFAULT 'ورزشکار آیرون‌لاگ',
      age INTEGER,
      weight_kg REAL NOT NULL DEFAULT 78,
      height_cm REAL NOT NULL DEFAULT 178,
      experience_level TEXT NOT NULL DEFAULT 'intermediate',
      weekly_days INTEGER NOT NULL DEFAULT 3,
      preferred_system TEXT NOT NULL DEFAULT 'ppl',
      unit TEXT NOT NULL DEFAULT 'kg',
      number_locale TEXT NOT NULL DEFAULT 'fa',
      calendar_type TEXT NOT NULL DEFAULT 'jalali',
      theme TEXT NOT NULL DEFAULT 'dark',
      accent TEXT NOT NULL DEFAULT 'lime',
      default_rest_sec INTEGER NOT NULL DEFAULT 90,
      sound_enabled INTEGER NOT NULL DEFAULT 1,
      haptic_enabled INTEGER NOT NULL DEFAULT 1,
      onboarded INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS training_programs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      goal_type TEXT NOT NULL DEFAULT 'hypertrophy',
      system_type TEXT NOT NULL DEFAULT 'ppl',
      days_per_week INTEGER NOT NULL DEFAULT 3,
      description TEXT NOT NULL DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 0,
      version INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS training_days (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      program_id INTEGER NOT NULL REFERENCES training_programs(id) ON DELETE CASCADE,
      day_order INTEGER NOT NULL DEFAULT 1,
      name TEXT NOT NULL,
      muscle_groups TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS exercises (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name_fa TEXT NOT NULL,
      name_en TEXT NOT NULL DEFAULT '',
      primary_muscle TEXT NOT NULL,
      secondary_muscles TEXT NOT NULL DEFAULT '',
      movement_type TEXT NOT NULL DEFAULT 'compound',
      equipment TEXT NOT NULL DEFAULT '',
      difficulty TEXT NOT NULL DEFAULT 'beginner',
      form_tips TEXT NOT NULL DEFAULT '',
      default_rest_sec INTEGER NOT NULL DEFAULT 90,
      is_custom INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS program_exercises (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      training_day_id INTEGER NOT NULL REFERENCES training_days(id) ON DELETE CASCADE,
      exercise_id INTEGER NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
      sort_order INTEGER NOT NULL DEFAULT 1,
      target_sets INTEGER NOT NULL DEFAULT 3,
      target_reps TEXT NOT NULL DEFAULT '8-12',
      intensity_type TEXT NOT NULL DEFAULT 'rpe',
      intensity_value TEXT NOT NULL DEFAULT '8',
      rest_sec INTEGER NOT NULL DEFAULT 90,
      notes TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS workout_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      program_id INTEGER REFERENCES training_programs(id) ON DELETE SET NULL,
      training_day_id INTEGER REFERENCES training_days(id) ON DELETE SET NULL,
      day_name TEXT NOT NULL,
      session_date TEXT NOT NULL,
      started_at TEXT NOT NULL DEFAULT (datetime('now')),
      completed_at TEXT,
      duration_min INTEGER NOT NULL DEFAULT 45,
      total_volume_kg REAL NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'completed'
    );

    CREATE TABLE IF NOT EXISTS workout_sets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE,
      exercise_id INTEGER NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
      set_number INTEGER NOT NULL DEFAULT 1,
      weight_kg REAL NOT NULL DEFAULT 0,
      reps INTEGER NOT NULL DEFAULT 0,
      rpe REAL,
      rest_sec INTEGER NOT NULL DEFAULT 90,
      status TEXT NOT NULL DEFAULT 'completed',
      set_type TEXT NOT NULL DEFAULT 'normal',
      is_pr INTEGER NOT NULL DEFAULT 0,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS personal_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      exercise_id INTEGER NOT NULL UNIQUE REFERENCES exercises(id) ON DELETE CASCADE,
      max_weight_kg REAL NOT NULL DEFAULT 0,
      max_reps INTEGER NOT NULL DEFAULT 0,
      max_volume_kg REAL NOT NULL DEFAULT 0,
      best_e1rm_kg REAL NOT NULL DEFAULT 0,
      achieved_at TEXT NOT NULL,
      session_id INTEGER REFERENCES workout_sessions(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      goal_type TEXT NOT NULL DEFAULT 'exercise_weight',
      exercise_id INTEGER REFERENCES exercises(id) ON DELETE SET NULL,
      current_value REAL NOT NULL DEFAULT 0,
      target_value REAL NOT NULL DEFAULT 0,
      unit TEXT NOT NULL DEFAULT 'kg',
      deadline TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS body_measurements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      recorded_at TEXT NOT NULL,
      weight_kg REAL,
      body_fat_pct REAL,
      chest_cm REAL,
      arm_cm REAL,
      waist_cm REAL,
      thigh_cm REAL,
      calf_cm REAL,
      neck_cm REAL,
      photo_data TEXT,
      notes TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      training_day_id INTEGER REFERENCES training_days(id) ON DELETE SET NULL,
      session_id INTEGER REFERENCES workout_sessions(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      note_date TEXT NOT NULL,
      parsed_status TEXT NOT NULL DEFAULT 'generated',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ai_profiles (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      profile_json TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ai_program_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      profile_snapshot_json TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ai_generated_programs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_id INTEGER NOT NULL REFERENCES ai_program_requests(id) ON DELETE CASCADE,
      current_version INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'preview',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ai_program_versions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      generated_program_id INTEGER NOT NULL REFERENCES ai_generated_programs(id) ON DELETE CASCADE,
      version_number INTEGER NOT NULL,
      program_json TEXT NOT NULL,
      change_summary TEXT NOT NULL DEFAULT '',
      change_reason TEXT NOT NULL DEFAULT '',
      safety_notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(generated_program_id, version_number)
    );

    CREATE TABLE IF NOT EXISTS ai_feedback_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_id INTEGER NOT NULL REFERENCES ai_program_requests(id) ON DELETE CASCADE,
      role TEXT NOT NULL,
      message_text TEXT NOT NULL,
      resulting_version_number INTEGER,
      change_summary TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS approved_programs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      generated_program_id INTEGER NOT NULL REFERENCES ai_generated_programs(id) ON DELETE CASCADE,
      training_program_id INTEGER NOT NULL REFERENCES training_programs(id) ON DELETE CASCADE,
      version_number INTEGER NOT NULL,
      program_name TEXT NOT NULL,
      approved_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ai_providers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      label TEXT NOT NULL,
      provider TEXT NOT NULL,
      model TEXT NOT NULL,
      base_url TEXT NOT NULL DEFAULT '',
      api_key_enc TEXT NOT NULL,
      masked_key TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 0,
      last_test_status TEXT NOT NULL DEFAULT 'untested',
      last_test_message TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const setCols = db.prepare('PRAGMA table_info(workout_sets)').all() as { name: string }[];
  if (!setCols.some((c) => c.name === 'set_type')) {
    db.exec("ALTER TABLE workout_sets ADD COLUMN set_type TEXT NOT NULL DEFAULT 'normal'");
  }
}

export function getDb(): Database.Database {
  if (globalForDb.__ironlogDb) {
    return globalForDb.__ironlogDb;
  }

  const dataDir = path.resolve(process.env.IRONLOG_DATA_DIR || path.join(process.cwd(), 'data'));
  fs.mkdirSync(dataDir, { recursive: true });
  const dbPath = path.join(dataDir, 'ironlog.db');

  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  initSchema(db);
  ensureSeedData(db);

  globalForDb.__ironlogDb = db;
  return db;
}
