export type WeightUnit = 'kg' | 'lb';
export type NumberLocale = 'fa' | 'en';
export type CalendarType = 'jalali' | 'gregorian';
export type ThemeMode = 'dark' | 'light';
export type AccentTheme = 'lime' | 'orange';
export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
export type ProgramSystemType =
  | 'ppl'
  | 'upper_lower'
  | 'full_body'
  | 'arnold'
  | 'bro_split'
  | 'custom';
export type ProgramGoalType =
  | 'hypertrophy'
  | 'strength'
  | 'cut'
  | 'beginner'
  | 'advanced'
  | 'custom';
export type MuscleGroup =
  | 'سینه'
  | 'پشت'
  | 'سرشانه'
  | 'جلو بازو'
  | 'پشت بازو'
  | 'پا'
  | 'همسترینگ'
  | 'ساق'
  | 'شکم'
  | 'کاردیو';
export type MovementType = 'compound' | 'isolation' | 'cardio' | 'core';
export type IntensityType = 'rpe' | 'percent' | 'rir';
export type SetStatus = 'completed' | 'incomplete' | 'failed';
export type SetType = 'normal' | 'warmup';
export type GoalType =
  | 'exercise_weight'
  | 'body_weight'
  | 'weekly_sessions'
  | 'volume'
  | 'body_fat'
  | 'challenge';
export type GoalStatus = 'active' | 'completed' | 'paused';

export interface UserProfile {
  id: number;
  name: string;
  age: number | null;
  weight_kg: number;
  height_cm: number;
  experience_level: ExperienceLevel;
  weekly_days: number;
  preferred_system: ProgramSystemType;
  unit: WeightUnit;
  number_locale: NumberLocale;
  calendar_type: CalendarType;
  theme: ThemeMode;
  accent: AccentTheme;
  default_rest_sec: number;
  sound_enabled: boolean;
  haptic_enabled: boolean;
  onboarded: boolean;
  created_at: string;
  updated_at: string;
}

export interface Exercise {
  id: number;
  name_fa: string;
  name_en: string;
  primary_muscle: MuscleGroup;
  secondary_muscles: string;
  movement_type: MovementType;
  equipment: string;
  difficulty: ExperienceLevel;
  form_tips: string;
  default_rest_sec: number;
  is_custom: boolean;
  created_at: string;
}

export interface ProgramExercise {
  id: number;
  training_day_id: number;
  exercise_id: number;
  sort_order: number;
  target_sets: number;
  target_reps: string;
  intensity_type: IntensityType;
  intensity_value: string;
  rest_sec: number;
  notes: string;
  exercise?: Exercise;
}

export interface TrainingDay {
  id: number;
  program_id: number;
  day_order: number;
  name: string;
  muscle_groups: string;
  notes: string;
  exercises: ProgramExercise[];
}

export interface TrainingProgram {
  id: number;
  name: string;
  goal_type: ProgramGoalType;
  system_type: ProgramSystemType;
  days_per_week: number;
  description: string;
  is_active: boolean;
  version: number;
  created_at: string;
  updated_at: string;
  days: TrainingDay[];
}

export interface WorkoutSet {
  id: number;
  session_id: number;
  exercise_id: number;
  set_number: number;
  weight_kg: number;
  reps: number;
  rpe: number | null;
  rest_sec: number;
  status: SetStatus;
  set_type: SetType;
  is_pr: boolean;
  notes: string;
  created_at: string;
  exercise_name_fa?: string;
  exercise_name_en?: string;
  primary_muscle?: MuscleGroup;
}

export interface WorkoutSession {
  id: number;
  program_id: number | null;
  training_day_id: number | null;
  day_name: string;
  session_date: string; // YYYY-MM-DD
  started_at: string;
  completed_at: string | null;
  duration_min: number;
  total_volume_kg: number;
  notes: string;
  status: 'in_progress' | 'completed';
  sets: WorkoutSet[];
}

export interface PersonalRecord {
  id: number;
  exercise_id: number;
  exercise_name_fa: string;
  exercise_name_en: string;
  primary_muscle: MuscleGroup;
  max_weight_kg: number;
  max_reps: number;
  max_volume_kg: number;
  best_e1rm_kg: number;
  achieved_at: string;
  session_id: number | null;
}

export interface Goal {
  id: number;
  title: string;
  goal_type: GoalType;
  exercise_id: number | null;
  exercise_name_fa?: string | null;
  current_value: number;
  target_value: number;
  unit: string;
  deadline: string | null;
  status: GoalStatus;
  created_at: string;
}

export interface BodyMeasurement {
  id: number;
  recorded_at: string;
  weight_kg: number | null;
  body_fat_pct: number | null;
  chest_cm: number | null;
  arm_cm: number | null;
  waist_cm: number | null;
  thigh_cm: number | null;
  calf_cm: number | null;
  neck_cm: number | null;
  photo_data: string | null;
  notes: string;
}

export interface WorkoutNote {
  id: number;
  training_day_id: number | null;
  session_id: number | null;
  title: string;
  content: string;
  note_date: string;
  parsed_status: string;
  created_at: string;
}

export interface SmartExerciseInsight {
  exercise_id: number;
  exercise_name_fa: string;
  last_best_weight_kg: number | null;
  last_best_reps: number | null;
  last_session_date: string | null;
  plateau_detected: boolean;
  suggestion_text: string;
  recommended_weight_kg: number | null;
  recommended_reps: number | null;
}

export type ExerciseTrend = 'improving' | 'plateau' | 'declining' | 'new';

export interface ExerciseProgressionPoint {
  session_id: number;
  session_date: string;
  day_name: string;
  max_weight_kg: number;
  reps_at_max: number;
  best_e1rm_kg: number;
  volume_kg: number;
  sets_count: number;
  sets_summary: { weight_kg: number; reps: number; set_type: SetType }[];
}

export interface ExerciseProgressionSummary {
  exercise_id: number;
  exercise_name_fa: string;
  exercise_name_en: string;
  primary_muscle: MuscleGroup;
  sessions_count: number;
  latest_date: string;
  latest_max_weight_kg: number;
  latest_reps_at_max: number;
  latest_best_e1rm_kg: number;
  latest_volume_kg: number;
  prev_max_weight_kg: number | null;
  prev_reps_at_max: number | null;
  prev_best_e1rm_kg: number | null;
  weight_delta_kg: number;
  e1rm_delta_kg: number;
  volume_delta_pct: number | null;
  pr_max_weight_kg: number;
  pr_best_e1rm_kg: number;
  trend: ExerciseTrend;
  trend_reason_fa: string;
  history_points: ExerciseProgressionPoint[];
}

export interface DashboardAnalytics {
  total_sessions: number;
  sessions_this_week: number;
  weekly_target: number;
  streak_weeks: number;
  streak_days: number;
  streak_status_message: string;
  weekly_volume_kg: number;
  prev_weekly_volume_kg: number;
  volume_change_pct: number;
  next_day: TrainingDay | null;
  weekly_volume_series: { label: string; volumeKg: number; sessions: number }[];
  muscle_distribution: { muscle: string; sets: number; volumeKg: number }[];
  recent_prs: PersonalRecord[];
  plateau_alerts: SmartExerciseInsight[];
  exercise_progressions: ExerciseProgressionSummary[];
}

export interface BootstrapPayload {
  profile: UserProfile;
  programs: TrainingProgram[];
  exercises: Exercise[];
  sessions: WorkoutSession[];
  personalRecords: PersonalRecord[];
  goals: Goal[];
  measurements: BodyMeasurement[];
  notes: WorkoutNote[];
  analytics: DashboardAnalytics;
  aiProviders: AiProviderConfigPublic[];
  hasEnvGeminiKey: boolean;
}

export interface ParsedNoteSet {
  setNumber: number;
  weight: number | null;
  reps: number | null;
  unit: WeightUnit;
  status: SetStatus;
  set_type?: SetType;
  rawLine: string;
  warning?: string;
}

export interface ParsedNoteExercise {
  rawTitle: string;
  matchedExerciseId: number | null;
  matchedExerciseName: string | null;
  confidence: 'exact' | 'fuzzy' | 'unmatched';
  sets: ParsedNoteSet[];
}

export interface ParsedNoteResult {
  title: string;
  detectedDateISO: string | null;
  detectedDateRaw: string | null;
  exercises: ParsedNoteExercise[];
  warnings: string[];
  errors: string[];
}

export type AiGender = 'male' | 'female' | 'prefer_not_to_say';
export type AiExperienceDuration =
  | 'beginner'
  | 'under_6m'
  | '6_to_12m'
  | '1_to_3y'
  | 'over_3y';
export type AiLocationType =
  | 'full_gym'
  | 'limited_gym'
  | 'home_dumbbells'
  | 'home_bodyweight'
  | 'outdoor';

export interface AiMusclePriorityItem {
  muscle: string;
  level: 'high' | 'medium' | 'low';
}

export interface AiProfileInput {
  // Step 1: Basic Info
  age: number | null;
  gender: AiGender;
  height_cm: number | null;
  weight_kg: number | null;
  target_weight_kg: number | null;
  experience_duration: AiExperienceDuration;
  days_per_week: number;
  session_duration_min: number;
  available_weekdays: string[];
  location: AiLocationType;
  basic_custom_note: string;

  // Step 2: Goals
  primary_goal: string;
  secondary_goals: string[];
  goals_custom_note: string;

  // Step 3: History & Level
  had_structured_program: 'yes' | 'no' | 'unsure';
  break_duration: string;
  compound_familiarity: string[];
  training_style_preference: 'free_weights' | 'machines' | 'balanced' | 'unsure';
  equipment_experience: string[];
  history_custom_note: string;

  // Step 4: Pain & Limitations
  affected_areas: string[];
  issue_types: string[];
  avoid_movements: string;
  medical_flags: string[];
  pain_custom_note: string;

  // Step 5: Priority Muscles
  priority_muscles: AiMusclePriorityItem[];
  muscles_custom_note: string;

  // Step 6: Movement Preferences
  liked_movements: string;
  disliked_movements: string;
  unavailable_equipment: string;
  weight_vs_reps_preference: 'heavy_low_rep' | 'moderate_hypertrophy' | 'higher_rep_endurance' | 'balanced';
  program_complexity: 'simple' | 'standard' | 'advanced';
  preferences_custom_note: string;

  // Step 7: Recovery & Lifestyle
  sleep_hours: string;
  stress_level: 'low' | 'moderate' | 'high';
  daily_activity: 'sedentary' | 'moderate' | 'active';
  cardio_days_per_week: number;
  cardio_preference: string;
  lifestyle_custom_note: string;
}

export interface AiExerciseAlternative {
  name_fa: string;
  name_en: string;
  equipment: string;
  reason: string;
}

export interface AiGeneratedExercise {
  order: number;
  name_fa: string;
  name_en: string;
  primary_muscle: MuscleGroup;
  movement_type: MovementType;
  equipment: string;
  sets: number;
  rep_range: string;
  intensity_type: IntensityType;
  intensity_value: string;
  initial_weight_guidance: string;
  rest_sec: number;
  form_tips: string;
  notes: string;
  alternatives: AiExerciseAlternative[];
}

export interface AiGeneratedDay {
  day_order: number;
  day_label: string;
  name: string;
  focus_muscles: string;
  estimated_duration_min: number;
  warmup_notes: string;
  day_notes: string;
  exercises: AiGeneratedExercise[];
}

export interface AiFittVp {
  frequency: string;
  intensity: string;
  time: string;
  type: string;
  volume: string;
  progression: string;
}

export interface AiProgressionPhase {
  weeks: string;
  title: string;
  focus: string;
  load_rule: string;
  deload_note: string;
}

export interface AiMuscleCoverage {
  muscle: string;
  weekly_sets: number;
  percentage: number;
}

export interface AiRecoveryGuide {
  warmup: string;
  sleep: string;
  hydration_and_nutrition: string;
  recovery_days: string;
  supplements_note: string;
}

export interface AiGeneratedProgramData {
  program_name: string;
  goal_summary: string;
  system_type: ProgramSystemType;
  system_label_fa: string;
  goal_type: ProgramGoalType;
  days_per_week: number;
  session_duration_min: number;
  experience_level_fa: string;
  duration_weeks: number;
  suitable_for: string;
  split_rationale: string;
  safety_warnings: string[];
  medical_disclaimer: string;
  fitt_vp: AiFittVp;
  muscle_coverage: AiMuscleCoverage[];
  progression_plan: AiProgressionPhase[];
  recovery_guide: AiRecoveryGuide;
  days: AiGeneratedDay[];
}

export interface AiProgramVersion {
  id: number;
  generated_program_id: number;
  version_number: number;
  program_data: AiGeneratedProgramData;
  change_summary: string;
  change_reason: string;
  safety_notes: string;
  created_at: string;
}

export interface AiFeedbackMessage {
  id: number;
  request_id: number;
  role: 'user' | 'assistant';
  message_text: string;
  resulting_version_number: number | null;
  change_summary: string;
  created_at: string;
}

export interface ApprovedProgramRecord {
  id: number;
  generated_program_id: number;
  training_program_id: number;
  version_number: number;
  program_name: string;
  approved_at: string;
}

export type AiProviderType =
  | 'gemini'
  | 'openai'
  | 'claude'
  | 'openrouter'
  | 'deepseek'
  | 'groq'
  | 'custom_openai';

export interface AiProviderConfigPublic {
  id: number;
  label: string;
  provider: AiProviderType;
  model: string;
  base_url: string;
  masked_key: string;
  is_active: boolean;
  last_test_status: 'untested' | 'ok' | 'error';
  last_test_message: string;
  created_at: string;
  updated_at: string;
}

export interface AiCoachState {
  aiProfile: AiProfileInput;
  activeRequestId: number | null;
  generatedProgramId: number | null;
  currentVersion: number;
  status: 'draft' | 'preview' | 'approved' | 'cancelled';
  versions: AiProgramVersion[];
  messages: AiFeedbackMessage[];
  approvedPrograms: ApprovedProgramRecord[];
}

