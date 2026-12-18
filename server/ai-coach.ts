import { GoogleGenAI, ThinkingLevel, Type, type Schema } from '@google/genai';
import { AI_PROVIDER_META_MAP } from '@/lib/ai-providers-meta';
import {
  getActiveAiProviderSecret,
  type DecryptedAiProviderSecret,
} from './ai-providers';
import type {
  AiFeedbackMessage,
  AiGeneratedDay,
  AiGeneratedExercise,
  AiGeneratedProgramData,
  AiProfileInput,
  AiProviderType,
  Exercise,
  IntensityType,
  MovementType,
  MuscleGroup,
  ProgramGoalType,
  ProgramSystemType,
} from '@/types/ironlog';

const DEFAULT_GEMINI_MODEL = 'gemini-4-hydrogen';

interface ResolvedAiTarget {
  provider: AiProviderType;
  model: string;
  baseUrl: string;
  apiKey: string;
  label: string;
}

function resolveActiveAiTarget(): ResolvedAiTarget {
  const active = getActiveAiProviderSecret();
  if (active) {
    return {
      provider: active.provider,
      model: active.model,
      baseUrl: active.baseUrl,
      apiKey: active.apiKey,
      label: active.label,
    };
  }

  const envKey = process.env.GEMINI_API_KEY?.trim();
  if (envKey && envKey !== 'MY_GEMINI_API_KEY') {
    return {
      provider: 'gemini',
      model: DEFAULT_GEMINI_MODEL,
      baseUrl: '',
      apiKey: envKey,
      label: 'کلید پیش‌فرض سیستم (Gemini)',
    };
  }

  throw new CoachApiError(
    'هیچ کلید API فعالی تنظیم نشده است. لطفاً از بخش «تنظیمات > اتصال سرویس‌های هوش مصنوعی» کلید یکی از سرویس‌ها (Gemini، OpenAI، Claude و...) را اضافه و فعال کنید.',
    400
  );
}

export class CoachApiError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.status = status;
  }
}

export interface RedFlagAssessment {
  hasRedFlags: boolean;
  reasons: string[];
  adviceText: string;
}

const RED_FLAG_KEYWORDS = [
  'درد شدید',
  'درد حاد',
  'بی‌حسی',
  'بی حسی',
  'گزگز',
  'تیرکش',
  'تیر کش',
  'تورم',
  'بیماری قلبی',
  'قلبی',
  'فشار خون بالا',
  'باردار',
  'حامله',
  'دیسک',
  'فتق',
  'پارگی',
  'شکستگی',
  'جراحی',
  'سرگیجه',
  'تنگی نفس',
];

export function assessMedicalRedFlags(profile: AiProfileInput, extraText = ''): RedFlagAssessment {
  const reasons: string[] = [];

  if (profile.medical_flags && profile.medical_flags.length > 0) {
    for (const flag of profile.medical_flags) {
      if (flag !== 'هیچکدام') reasons.push(flag);
    }
  }

  if (profile.issue_types.includes('درد فعلی') || profile.issue_types.includes('جراحی قبلی')) {
    reasons.push(
      profile.issue_types.filter((t) => t === 'درد فعلی' || t === 'جراحی قبلی').join(' و ')
    );
  }

  const combinedText = [
    profile.pain_custom_note,
    profile.avoid_movements,
    profile.basic_custom_note,
    profile.goals_custom_note,
    extraText,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  for (const kw of RED_FLAG_KEYWORDS) {
    if (combinedText.includes(kw)) {
      reasons.push(`گزارش «${kw}»`);
    }
  }

  const uniqueReasons = Array.from(new Set(reasons));
  const hasRedFlags = uniqueReasons.length > 0;

  return {
    hasRedFlags,
    reasons: uniqueReasons,
    adviceText: hasRedFlags
      ? 'توجه ایمنی: با توجه به درد، سابقه آسیب یا شرایط پزشکی ثبت‌شده، این برنامه جایگزین تشخیص یا تجویز پزشکی نیست. پیش از شروع تمرینات یا در صورت بروز درد تیز، بی‌حسی یا ناراحتی، حتماً با پزشک متخصص یا فیزیوتراپیست مشورت کنید و حرکات با فشار روی ناحیه حساس را حذف نمایید.'
      : 'نکته ایمنی: این برنامه با اهداف تناسب اندام و بدنسازی طراحی شده و جایگزین مشاوره پزشکی نیست. در صورت بروز هرگونه درد مفصلی غیرعادی، حرکت را متوقف کنید.',
  };
}

const PROGRAM_DATA_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    program_name: { type: Type.STRING },
    goal_summary: { type: Type.STRING },
    system_type: {
      type: Type.STRING,
      description: 'Must be one of: ppl, upper_lower, full_body, arnold, bro_split, custom',
    },
    system_label_fa: { type: Type.STRING },
    goal_type: {
      type: Type.STRING,
      description: 'Must be one of: hypertrophy, strength, cut, beginner, advanced, custom',
    },
    days_per_week: { type: Type.INTEGER },
    session_duration_min: { type: Type.INTEGER },
    experience_level_fa: { type: Type.STRING },
    duration_weeks: { type: Type.INTEGER },
    suitable_for: { type: Type.STRING },
    split_rationale: { type: Type.STRING },
    safety_warnings: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    medical_disclaimer: { type: Type.STRING },
    fitt_vp: {
      type: Type.OBJECT,
      properties: {
        frequency: { type: Type.STRING },
        intensity: { type: Type.STRING },
        time: { type: Type.STRING },
        type: { type: Type.STRING },
        volume: { type: Type.STRING },
        progression: { type: Type.STRING },
      },
      required: ['frequency', 'intensity', 'time', 'type', 'volume', 'progression'],
    },
    muscle_coverage: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          muscle: { type: Type.STRING },
          weekly_sets: { type: Type.INTEGER },
          percentage: { type: Type.INTEGER },
        },
        required: ['muscle', 'weekly_sets', 'percentage'],
      },
    },
    progression_plan: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          weeks: { type: Type.STRING },
          title: { type: Type.STRING },
          focus: { type: Type.STRING },
          load_rule: { type: Type.STRING },
          deload_note: { type: Type.STRING },
        },
        required: ['weeks', 'title', 'focus', 'load_rule', 'deload_note'],
      },
    },
    recovery_guide: {
      type: Type.OBJECT,
      properties: {
        warmup: { type: Type.STRING },
        sleep: { type: Type.STRING },
        hydration_and_nutrition: { type: Type.STRING },
        recovery_days: { type: Type.STRING },
        supplements_note: { type: Type.STRING },
      },
      required: ['warmup', 'sleep', 'hydration_and_nutrition', 'recovery_days', 'supplements_note'],
    },
    days: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          day_order: { type: Type.INTEGER },
          day_label: { type: Type.STRING },
          name: { type: Type.STRING },
          focus_muscles: { type: Type.STRING },
          estimated_duration_min: { type: Type.INTEGER },
          warmup_notes: { type: Type.STRING },
          day_notes: { type: Type.STRING },
          exercises: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                order: { type: Type.INTEGER },
                name_fa: { type: Type.STRING },
                name_en: { type: Type.STRING },
                primary_muscle: {
                  type: Type.STRING,
                  description:
                    'One of: سینه, پشت, سرشانه, جلو بازو, پشت بازو, پا, همسترینگ, ساق, شکم, کاردیو',
                },
                movement_type: {
                  type: Type.STRING,
                  description: 'One of: compound, isolation, cardio, core',
                },
                equipment: { type: Type.STRING },
                sets: { type: Type.INTEGER },
                rep_range: { type: Type.STRING },
                intensity_type: {
                  type: Type.STRING,
                  description: 'One of: rpe, percent, rir',
                },
                intensity_value: { type: Type.STRING },
                initial_weight_guidance: { type: Type.STRING },
                rest_sec: { type: Type.INTEGER },
                form_tips: { type: Type.STRING },
                notes: { type: Type.STRING },
                alternatives: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name_fa: { type: Type.STRING },
                      name_en: { type: Type.STRING },
                      equipment: { type: Type.STRING },
                      reason: { type: Type.STRING },
                    },
                    required: ['name_fa', 'name_en', 'equipment', 'reason'],
                  },
                },
              },
              required: [
                'order',
                'name_fa',
                'name_en',
                'primary_muscle',
                'movement_type',
                'equipment',
                'sets',
                'rep_range',
                'intensity_type',
                'intensity_value',
                'initial_weight_guidance',
                'rest_sec',
                'form_tips',
                'notes',
                'alternatives',
              ],
            },
          },
        },
        required: [
          'day_order',
          'day_label',
          'name',
          'focus_muscles',
          'estimated_duration_min',
          'warmup_notes',
          'day_notes',
          'exercises',
        ],
      },
    },
  },
  required: [
    'program_name',
    'goal_summary',
    'system_type',
    'system_label_fa',
    'goal_type',
    'days_per_week',
    'session_duration_min',
    'experience_level_fa',
    'duration_weeks',
    'suitable_for',
    'split_rationale',
    'safety_warnings',
    'medical_disclaimer',
    'fitt_vp',
    'muscle_coverage',
    'progression_plan',
    'recovery_guide',
    'days',
  ],
};

const MODIFICATION_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    assistant_reply: { type: Type.STRING },
    change_summary: { type: Type.STRING },
    change_reason: { type: Type.STRING },
    safety_conflict_warning: { type: Type.STRING },
    program: PROGRAM_DATA_SCHEMA,
  },
  required: [
    'assistant_reply',
    'change_summary',
    'change_reason',
    'safety_conflict_warning',
    'program',
  ],
};

const NON_GEMINI_PROGRAM_JSON_GUIDE = `
خروجی باید فقط و فقط یک آبجکت JSON معتبر (بدون هیچ متن اضافی یا مارک‌داون) دقیقاً با ساختار زیر باشد:
{
  "program_name": "string",
  "goal_summary": "string",
  "system_type": "ppl | upper_lower | full_body | arnold | bro_split | custom",
  "system_label_fa": "string",
  "goal_type": "hypertrophy | strength | cut | beginner | advanced | custom",
  "days_per_week": number,
  "session_duration_min": number,
  "experience_level_fa": "string",
  "duration_weeks": number,
  "suitable_for": "string",
  "split_rationale": "string",
  "safety_warnings": ["string"],
  "medical_disclaimer": "string",
  "fitt_vp": {
    "frequency": "string",
    "intensity": "string",
    "time": "string",
    "type": "string",
    "volume": "string",
    "progression": "string"
  },
  "muscle_coverage": [{ "muscle": "string", "weekly_sets": number, "percentage": number }],
  "progression_plan": [{ "weeks": "string", "title": "string", "focus": "string", "load_rule": "string", "deload_note": "string" }],
  "recovery_guide": {
    "warmup": "string",
    "sleep": "string",
    "hydration_and_nutrition": "string",
    "recovery_days": "string",
    "supplements_note": "string"
  },
  "days": [{
    "day_order": number,
    "day_label": "string",
    "name": "string",
    "focus_muscles": "string",
    "estimated_duration_min": number,
    "warmup_notes": "string",
    "day_notes": "string",
    "exercises": [{
      "order": number,
      "name_fa": "string",
      "name_en": "string",
      "primary_muscle": "سینه | پشت | سرشانه | جلو بازو | پشت بازو | پا | همسترینگ | ساق | شکم | کاردیو",
      "movement_type": "compound | isolation | cardio | core",
      "equipment": "string",
      "sets": number,
      "rep_range": "string",
      "intensity_type": "rpe | percent | rir",
      "intensity_value": "string",
      "initial_weight_guidance": "string",
      "rest_sec": number,
      "form_tips": "string",
      "notes": "string",
      "alternatives": [{ "name_fa": "string", "name_en": "string", "equipment": "string", "reason": "string" }]
    }]
  }]
}`;

const NON_GEMINI_MODIFICATION_JSON_GUIDE = `
خروجی باید فقط و فقط یک آبجکت JSON معتبر (بدون هیچ متن اضافی یا مارک‌داون) دقیقاً با این ساختار باشد:
{
  "assistant_reply": "string",
  "change_summary": "string",
  "change_reason": "string",
  "safety_conflict_warning": "string",
  "program": { ...دقیقاً مطابق ساختار کامل program در نسخه فعلی... }
}`;

function buildExerciseCatalogPrompt(exercises: Exercise[]): string {
  return exercises
    .slice(0, 90)
    .map((e) => `${e.name_fa} (${e.name_en}) [${e.primary_muscle}, ${e.equipment}]`)
    .join('\n');
}

function mapProviderError(err: unknown, providerName = 'سرویس هوشمند'): CoachApiError {
  if (err instanceof CoachApiError) return err;
  const msg = err instanceof Error ? err.message : String(err);
  const statusMatch = msg.match(/\b(400|401|402|403|404|429|500|502|503)\b/);
  const status = statusMatch ? Number(statusMatch[1]) : 500;

  if (
    status === 401 ||
    status === 403 ||
    msg.includes('PERMISSION_DENIED') ||
    msg.includes('API_KEY_INVALID') ||
    msg.toLowerCase().includes('invalid api key') ||
    msg.toLowerCase().includes('authentication')
  ) {
    return new CoachApiError(
      `کلید API برای ${providerName} نامعتبر یا فاقد دسترسی است. لطفاً کلید را در بخش تنظیمات بررسی کنید.`,
      status === 401 ? 401 : 403
    );
  }
  if (status === 402 || msg.toLowerCase().includes('insufficient') || msg.toLowerCase().includes('credit')) {
    return new CoachApiError(
      `اعتبار حساب شما در ${providerName} کافی نیست. لطفاً موجودی API یا سرویس فعال دیگری را در تنظیمات انتخاب کنید.`,
      402
    );
  }
  if (status === 429 || msg.includes('RESOURCE_EXHAUSTED') || msg.toLowerCase().includes('rate limit')) {
    return new CoachApiError(
      `سهمیه درخواست‌های لحظه‌ای ${providerName} پر شده است. چند لحظه صبر کنید یا سرویس دیگری را فعال کنید.`,
      429
    );
  }
  if (status === 404 || msg.includes('NOT_FOUND') || msg.toLowerCase().includes('model_not_found')) {
    return new CoachApiError(
      `مدل انتخاب‌شده در ${providerName} یافت نشد یا در دسترس نیست. نام مدل را در تنظیمات بررسی کنید.`,
      404
    );
  }
  if (msg.includes('TimeoutError') || msg.toLowerCase().includes('aborted')) {
    return new CoachApiError(
      `زمان پاسخ‌گویی ${providerName} به پایان رسید. لطفاً دوباره امتحان کنید.`,
      504
    );
  }
  return new CoachApiError(
    `در ارتباط با ${providerName} خطایی رخ داد. لطفاً کلید، نام مدل و اتصال اینترنت سرور را بررسی کنید.`,
    status >= 400 && status < 600 ? status : 500
  );
}

async function withRetry<T>(
  fn: () => Promise<T>,
  providerName: string,
  maxRetries = 2
): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (err instanceof CoachApiError && err.status < 500) {
        throw err;
      }
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('503') ||
        msg.includes('500') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('fetch failed') ||
        msg.includes('ECONNRESET');
      if (!isTransient || attempt === maxRetries) {
        throw mapProviderError(err, providerName);
      }
      await new Promise((r) => setTimeout(r, 700 * Math.pow(2, attempt)));
    }
  }
  throw mapProviderError(lastErr, providerName);
}

function extractJsonObjectFromText(rawText: string): string {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return candidate.slice(firstBrace, lastBrace + 1);
  }
  return candidate;
}

const VALID_SYSTEM_TYPES = new Set<ProgramSystemType>([
  'ppl',
  'upper_lower',
  'full_body',
  'arnold',
  'bro_split',
  'custom',
]);
const VALID_GOAL_TYPES = new Set<ProgramGoalType>([
  'hypertrophy',
  'strength',
  'cut',
  'beginner',
  'advanced',
  'custom',
]);
const VALID_MUSCLES = new Set<MuscleGroup>([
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
]);
const VALID_MOVEMENT_TYPES = new Set<MovementType>(['compound', 'isolation', 'cardio', 'core']);
const VALID_INTENSITY_TYPES = new Set<IntensityType>(['rpe', 'percent', 'rir']);

function normalizeGeneratedProgram(
  raw: Partial<AiGeneratedProgramData>,
  fallbackProfile: AiProfileInput
): AiGeneratedProgramData {
  const rawDays = Array.isArray(raw.days) ? raw.days : [];
  if (rawDays.length === 0) {
    throw new CoachApiError('ساختار روزهای برنامه ناقص بود. لطفاً دوباره امتحان کنید.', 502);
  }

  const days: AiGeneratedDay[] = rawDays.map((d, dIdx) => {
    const rawEx = Array.isArray(d?.exercises) ? d.exercises : [];
    const exercises: AiGeneratedExercise[] = rawEx.map((ex, eIdx) => {
      const muscle = VALID_MUSCLES.has(ex?.primary_muscle as MuscleGroup)
        ? (ex.primary_muscle as MuscleGroup)
        : 'سینه';
      const movementType = VALID_MOVEMENT_TYPES.has(ex?.movement_type as MovementType)
        ? (ex.movement_type as MovementType)
        : 'compound';
      const intensityType = VALID_INTENSITY_TYPES.has(ex?.intensity_type as IntensityType)
        ? (ex.intensity_type as IntensityType)
        : 'rpe';

      return {
        order: Number(ex?.order) || eIdx + 1,
        name_fa: String(ex?.name_fa || `حرکت ${eIdx + 1}`),
        name_en: String(ex?.name_en || ''),
        primary_muscle: muscle,
        movement_type: movementType,
        equipment: String(ex?.equipment || 'هالتر / دمبل'),
        sets: Math.max(1, Math.min(10, Math.round(Number(ex?.sets) || 3))),
        rep_range: String(ex?.rep_range || '8-12'),
        intensity_type: intensityType,
        intensity_value: String(ex?.intensity_value || '8'),
        initial_weight_guidance: String(
          ex?.initial_weight_guidance || 'با وزنه‌ای شروع کنید که ۲ تکرار ذخیره (RIR 2) داشته باشید.'
        ),
        rest_sec: Math.max(30, Math.min(300, Math.round(Number(ex?.rest_sec) || 90))),
        form_tips: String(ex?.form_tips || 'حرکت را با کنترل کامل و دامنه استاندارد اجرا کنید.'),
        notes: String(ex?.notes || ''),
        alternatives: Array.isArray(ex?.alternatives)
          ? ex.alternatives.map((alt) => ({
              name_fa: String(alt?.name_fa || ''),
              name_en: String(alt?.name_en || ''),
              equipment: String(alt?.equipment || ''),
              reason: String(alt?.reason || ''),
            }))
          : [],
      };
    });

    return {
      day_order: Number(d?.day_order) || dIdx + 1,
      day_label: String(d?.day_label || `روز ${dIdx + 1}`),
      name: String(d?.name || `جلسه ${dIdx + 1}`),
      focus_muscles: String(d?.focus_muscles || 'فول‌بادی'),
      estimated_duration_min:
        Number(d?.estimated_duration_min) || fallbackProfile.session_duration_min || 60,
      warmup_notes: String(d?.warmup_notes || '۵ دقیقه گرم‌کردن عمومی و ۲ ست سبک در حرکت اول'),
      day_notes: String(d?.day_notes || ''),
      exercises,
    };
  });

  const sysType = VALID_SYSTEM_TYPES.has(raw.system_type as ProgramSystemType)
    ? (raw.system_type as ProgramSystemType)
    : 'custom';
  const goalType = VALID_GOAL_TYPES.has(raw.goal_type as ProgramGoalType)
    ? (raw.goal_type as ProgramGoalType)
    : 'hypertrophy';

  return {
    program_name: String(raw.program_name || 'برنامه اختصاصی مربی هوشمند'),
    goal_summary: String(raw.goal_summary || fallbackProfile.primary_goal || 'تناسب اندام و رشد عضلانی'),
    system_type: sysType,
    system_label_fa: String(raw.system_label_fa || 'برنامه اختصاصی'),
    goal_type: goalType,
    days_per_week: Number(raw.days_per_week) || days.length,
    session_duration_min:
      Number(raw.session_duration_min) || fallbackProfile.session_duration_min || 60,
    experience_level_fa: String(raw.experience_level_fa || 'متوسط'),
    duration_weeks: Number(raw.duration_weeks) || 8,
    suitable_for: String(raw.suitable_for || 'ورزشکاران متناسب با پروفایل ثبت‌شده'),
    split_rationale: String(raw.split_rationale || 'انتخاب‌شده بر اساس روزهای تمرین و ریکاوری هفتگی.'),
    safety_warnings: Array.isArray(raw.safety_warnings)
      ? raw.safety_warnings.map((w) => String(w))
      : [],
    medical_disclaimer: String(
      raw.medical_disclaimer ||
        'این برنامه جایگزین مشاوره پزشکی نیست؛ در صورت بروز درد تیز تمرین را متوقف کنید.'
    ),
    fitt_vp: {
      frequency: String(raw.fitt_vp?.frequency || `${days.length} جلسه در هفته`),
      intensity: String(raw.fitt_vp?.intensity || 'RPE 7-9'),
      time: String(
        raw.fitt_vp?.time || `${fallbackProfile.session_duration_min || 60} دقیقه در هر جلسه`
      ),
      type: String(raw.fitt_vp?.type || 'تمرین مقاومتی ساختاریافته'),
      volume: String(raw.fitt_vp?.volume || '۱۰ تا ۱۶ ست هفتگی برای عضلات اصلی'),
      progression: String(raw.fitt_vp?.progression || 'اضافه‌بار تدریجی هفتگی + هفته Deload'),
    },
    muscle_coverage: Array.isArray(raw.muscle_coverage) ? raw.muscle_coverage : [],
    progression_plan: Array.isArray(raw.progression_plan) ? raw.progression_plan : [],
    recovery_guide: {
      warmup: String(raw.recovery_guide?.warmup || '۵ تا ۱۰ دقیقه گرم‌کردن پویا پیش از هر جلسه'),
      sleep: String(raw.recovery_guide?.sleep || '۷ تا ۸ ساعت خواب باکیفیت شبانه'),
      hydration_and_nutrition: String(
        raw.recovery_guide?.hydration_and_nutrition || 'تأمین پروتئین کافی و آب کافی در طول روز'
      ),
      recovery_days: String(raw.recovery_guide?.recovery_days || 'استراحت فعال در روزهای غیرتمرینی'),
      supplements_note: String(
        raw.recovery_guide?.supplements_note || 'مکمل‌ها اختیاری هستند و اولویت با تغذیه کامل است.'
      ),
    },
    days,
  };
}

function getOpenAiChatCompletionsUrl(baseUrl: string): string {
  const clean = baseUrl.trim().replace(/\/+$/, '');
  if (clean.endsWith('/chat/completions')) return clean;
  return `${clean}/chat/completions`;
}

async function callOpenAiCompatibleJson(params: {
  target: ResolvedAiTarget;
  systemInstruction: string;
  userPrompt: string;
  maxTokens?: number;
}): Promise<string> {
  const url = getOpenAiChatCompletionsUrl(params.target.baseUrl);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${params.target.apiKey}`,
  };
  if (params.target.provider === 'openrouter') {
    headers['X-Title'] = 'IronLog Pro';
  }

  const makeRequest = async (useJsonResponseFormat: boolean) => {
    const body: Record<string, unknown> = {
      model: params.target.model,
      messages: [
        { role: 'system', content: params.systemInstruction },
        { role: 'user', content: params.userPrompt },
      ],
      temperature: 0.4,
      max_tokens: params.maxTokens ?? 8192,
    };
    if (useJsonResponseFormat) {
      body.response_format = { type: 'json_object' };
    }

    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(90_000),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      if (
        useJsonResponseFormat &&
        res.status === 400 &&
        errBody.toLowerCase().includes('response_format')
      ) {
        return makeRequest(false);
      }
      throw new Error(`HTTP ${res.status}: ${errBody.slice(0, 240)}`);
    }

    const data = (await res.json()) as {
      choices?: { message?: { content?: string | Array<{ text?: string }> } }[];
    };
    const content = data.choices?.[0]?.message?.content;
    if (typeof content === 'string') return content;
    if (Array.isArray(content)) {
      return content.map((part) => part.text ?? '').join('');
    }
    return '';
  };

  return makeRequest(true);
}

async function callClaudeJson(params: {
  target: ResolvedAiTarget;
  systemInstruction: string;
  userPrompt: string;
  maxTokens?: number;
}): Promise<string> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': params.target.apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: params.target.model,
      max_tokens: params.maxTokens ?? 8192,
      system: params.systemInstruction,
      messages: [{ role: 'user', content: params.userPrompt }],
      temperature: 0.4,
    }),
    signal: AbortSignal.timeout(90_000),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status}: ${errBody.slice(0, 240)}`);
  }

  const data = (await res.json()) as {
    content?: Array<{ type?: string; text?: string }>;
  };
  return (data.content ?? [])
    .filter((block) => block.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text ?? '')
    .join('');
}

async function callActiveAiJson<T>(params: {
  target: ResolvedAiTarget;
  systemInstruction: string;
  userPrompt: string;
  geminiSchema: Schema;
  nonGeminiSchemaGuide: string;
}): Promise<T> {
  const providerMeta = AI_PROVIDER_META_MAP[params.target.provider];
  const providerLabel = `${providerMeta.shortName} (${params.target.model})`;

  return withRetry(async () => {
    let rawText = '';

    if (params.target.provider === 'gemini') {
      const ai = new GoogleGenAI({
        apiKey: params.target.apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'ironlog',
          },
        },
      });
      const supportsThinking =
        params.target.model.startsWith('gemini-4') ||
        (params.target.model.startsWith('gemini-3') && !params.target.model.includes('lite'));

      const response = await ai.models.generateContent({
        model: params.target.model,
        contents: params.userPrompt,
        config: {
          systemInstruction: params.systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: params.geminiSchema,
          ...(supportsThinking ? { thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM } } : {}),
        },
      });
      rawText = (response.text ?? '').trim();
    } else if (params.target.provider === 'claude') {
      rawText = await callClaudeJson({
        target: params.target,
        systemInstruction: `${params.systemInstruction}\n\nحتماً فقط JSON خام بدون متن اضافی برگردان.`,
        userPrompt: `${params.userPrompt}\n\n${params.nonGeminiSchemaGuide}`,
      });
    } else {
      rawText = await callOpenAiCompatibleJson({
        target: params.target,
        systemInstruction: `${params.systemInstruction}\n\nحتماً فقط یک آبجکت JSON معتبر برگردان.`,
        userPrompt: `${params.userPrompt}\n\n${params.nonGeminiSchemaGuide}`,
      });
    }

    if (!rawText) {
      throw new CoachApiError('پاسخ معتبری از سرویس هوش مصنوعی دریافت نشد.', 502);
    }

    const cleanedJson = extractJsonObjectFromText(rawText);
    try {
      return JSON.parse(cleanedJson) as T;
    } catch {
      throw new CoachApiError(
        `مدل ${params.target.model} خروجی JSON معتبری تولید نکرد. لطفاً دوباره امتحان کنید یا مدل دقیق‌تری انتخاب کنید.`,
        502
      );
    }
  }, providerLabel);
}

export async function testAiProviderConnection(
  secret: DecryptedAiProviderSecret
): Promise<{ ok: boolean; message: string }> {
  const providerMeta = AI_PROVIDER_META_MAP[secret.provider];
  const providerLabel = `${providerMeta.shortName} (${secret.model})`;
  try {
    if (secret.provider === 'gemini') {
      const ai = new GoogleGenAI({
        apiKey: secret.apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'ironlog',
          },
        },
      });
      const res = await ai.models.generateContent({
        model: secret.model,
        contents: 'Reply with a single word: OK',
        config: { maxOutputTokens: 16 },
      });
      if (!res.text) {
        return { ok: false, message: 'پاسخی از Gemini دریافت نشد.' };
      }
      return { ok: true, message: `اتصال به ${providerLabel} با موفقیت برقرار شد.` };
    }

    if (secret.provider === 'claude') {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': secret.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: secret.model,
          max_tokens: 16,
          messages: [{ role: 'user', content: 'Reply with OK' }],
        }),
        signal: AbortSignal.timeout(20_000),
      });
      if (!res.ok) {
        const body = await res.text().catch(() => '');
        throw new Error(`HTTP ${res.status}: ${body.slice(0, 200)}`);
      }
      return { ok: true, message: `اتصال به ${providerLabel} با موفقیت برقرار شد.` };
    }

    const url = getOpenAiChatCompletionsUrl(secret.baseUrl);
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${secret.apiKey}`,
    };
    if (secret.provider === 'openrouter') {
      headers['X-Title'] = 'IronLog Pro';
    }
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: secret.model,
        messages: [{ role: 'user', content: 'Reply with OK' }],
        max_tokens: 16,
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status}: ${body.slice(0, 200)}`);
    }
    return { ok: true, message: `اتصال به ${providerLabel} با موفقیت برقرار شد.` };
  } catch (err) {
    const mapped = mapProviderError(err, providerLabel);
    return { ok: false, message: mapped.message };
  }
}

const COACH_SYSTEM_INSTRUCTION = `
شما «مربی هوشمند آیرون‌لاگ»، یک مربی بدنسازی حرفه‌ای، علمی، دلسوز و فارسی‌زبان هستید.
قوانین قطعی شما:
1. زبان تمام خروجی‌ها (به‌جز نام انگلیسی حرکات در فیلد name_en) باید فارسی طبیعی، محترمانه، علمی و انگیزشی باشد.
2. اصول طراحی برنامه FITT-VP و علوم تمرین را رعایت کنید:
   - انتخاب تقسیم‌بندی (Split) بر اساس تعداد روزهای هفته و سابقه:
     * ۲ روز: Full Body
     * ۳ روز: Full Body یا Push/Pull/Legs یا Upper/Lower
     * ۴ روز: Upper/Lower یا Push/Pull/Legs چرخشی
     * ۵ روز: Upper/Lower + Push/Pull/Legs یا Bro/Power-Hypertrophy
     * ۶ روز: Push/Pull/Legs دو بار در هفته
   - رعایت حجم تمرین متناسب با سطح (مبتدی: ۸-۱۲ ست هفتگی برای هر عضله بزرگ؛ متوسط: ۱۲-۱۸ ست؛ پیشرفته: ۱۴-۲۰ ست)
   - ترتیب استاندارد حرکات: ابتدا حرکات چندمفصلی (Compound) با اولویت ایمنی، سپس حرکات تک‌مفصلی (Isolation)، و در پایان شکم یا کاردیو در صورت نیاز
   - تنظیم زمان هر جلسه دقیقاً متناسب با زمان در دسترس کاربر (مثلاً برای ۴۵ دقیقه تعداد حرکات و ست‌ها واقع‌بینانه باشد)
   - تنظیم بازه تکرار، شدت (RPE یا %1RM یا RIR) و استراحت متناسب با هدف و تجربه
   - پیشنهاد وزنه اولیه یا روش دقیق یافتن وزنه مناسب (RIR/RPE در ست اول گرم‌کردن و کاری)
   - ارائه ۱ تا ۲ جایگزین واقعی و ایمن برای هر حرکت (مخصوص شلوغی باشگاه یا نبود دستگاه)
   - ارائه برنامه پیشرفت ۴ تا ۱۲ هفته‌ای (Progressive Overload + هفته Deload)
3. قوانین ایمنی پزشکی (حیاتی):
   - هرگز ادعای تشخیص پزشکی، درمان بیماری یا تجویز دارو/مکمل درمانی نکنید.
   - اگر کاربر درد فعلی، آسیب، بیماری قلبی، بارداری، دیسک/فتق، بی‌حسی، تورم یا محدودیت حرکتی دارد:
     * هر حرکت پرفشار روی ناحیه آسیب‌دیده را حذف یا با نسخه کم‌فشار و ایمن جایگزین کنید.
     * در safety_warnings هشدار واضح و محترمانه بدهید و مشورت با پزشک یا فیزیوتراپیست را توصیه کنید.
4. نام حرکات را تا حد امکان منطبق بر لیست حرکات کتابخانه آیرون‌لاگ انتخاب کنید تا با برنامه و ثبت تمرین هماهنگ باشد.
`;

export async function generateCoachProgram(
  profile: AiProfileInput,
  exercises: Exercise[]
): Promise<{ program: AiGeneratedProgramData; assistantWelcome: string }> {
  const target = resolveActiveAiTarget();
  const redFlags = assessMedicalRedFlags(profile);
  const catalog = buildExerciseCatalogPrompt(exercises);

  const prompt = `
بر اساس پروفایل کامل زیر، یک برنامه بدنسازی شخصی‌سازی‌شده و علمی طراحی کن.

اطلاعات ورزشکار (JSON):
${JSON.stringify(profile, null, 2)}

ارزیابی ریسک و علائم هشدار شناسایی‌شده:
${JSON.stringify(redFlags, null, 2)}

کتابخانه حرکات موجود در اپلیکیشن آیرون‌لاگ (برای تطابق دقیق نام فارسی و انگلیسی):
${catalog}

الزامات خروجی:
- تعداد روزهای داخل آرایه days دقیقاً برابر ${profile.days_per_week} روز باشد.
- هر روز تمرین متناسب با زمان ${profile.session_duration_min} دقیقه چیده شود.
- محل تمرین (${profile.location}) و تجهیزات ناموجود (${profile.unavailable_equipment || 'ندارد'}) کاملاً رعایت شود.
- حرکات دوست‌داشتنی کاربر در صورت هماهنگی با ایمنی و هدف لحاظ شوند و حرکات نامطلوب یا ممنوعه هرگز آورده نشوند.
- در muscle_coverage جمع ست‌های هفتگی هر گروه عضلانی اصلی و درصد سهم آن محاسبه شود.
- در progression_plan یک مسیر ۸ تا ۱۲ هفته‌ای شامل فاز تطبیق، رشد و Deload تعریف کن.
- حتماً safety_warnings و medical_disclaimer را دقیق و دلسوزانه بنویس.
`;

  const rawProgram = await callActiveAiJson<Partial<AiGeneratedProgramData>>({
    target,
    systemInstruction: COACH_SYSTEM_INSTRUCTION,
    userPrompt: prompt,
    geminiSchema: PROGRAM_DATA_SCHEMA,
    nonGeminiSchemaGuide: NON_GEMINI_PROGRAM_JSON_GUIDE,
  });

  const program = normalizeGeneratedProgram(rawProgram, profile);
  if (redFlags.hasRedFlags) {
    if (!program.safety_warnings.some((w) => w.includes('پزشک') || w.includes('فیزیو'))) {
      program.safety_warnings = [redFlags.adviceText, ...program.safety_warnings];
    }
    program.medical_disclaimer = redFlags.adviceText;
  }

  const assistantWelcome = `سلام! برنامه «${program.program_name}» بر اساس ${program.days_per_week} روز تمرین در هفته (${program.system_label_fa}) و زمان ${program.session_duration_min} دقیقه‌ای تو توسط ${target.label} (${target.model}) طراحی شد. می‌تونی تمام روزها و حرکات رو ببینی و هر تغییری مثل تعویض حرکت، کم‌وزیاد کردن حجم، یا تطبیق با درد یا زمان رو همینجا بهم بگی تا فوراً اصلاحش کنم.`;

  return { program, assistantWelcome };
}

export async function modifyCoachProgram(params: {
  currentProgram: AiGeneratedProgramData;
  currentVersion: number;
  feedbackMessage: string;
  profile: AiProfileInput;
  recentMessages: AiFeedbackMessage[];
  exercises: Exercise[];
}): Promise<{
  assistantReply: string;
  changeSummary: string;
  changeReason: string;
  safetyConflictWarning: string;
  program: AiGeneratedProgramData;
}> {
  const target = resolveActiveAiTarget();
  const redFlags = assessMedicalRedFlags(params.profile, params.feedbackMessage);
  const catalog = buildExerciseCatalogPrompt(params.exercises);

  const chatContext = params.recentMessages
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'کاربر' : 'مربی'}: ${m.message_text}`)
    .join('\n');

  const prompt = `
کاربر در حال بازبینی نسخه ${params.currentVersion} برنامه تمرینی خود است و این درخواست اصلاح را ثبت کرده است:
«${params.feedbackMessage}»

ارزیابی ایمنی روی پروفایل و پیام فعلی:
${JSON.stringify(redFlags, null, 2)}

تاریخچه مکالمه اخیر:
${chatContext || 'ندارد'}

پروفایل اولیه ورزشکار:
${JSON.stringify(params.profile, null, 2)}

برنامه فعلی (نسخه ${params.currentVersion}):
${JSON.stringify(params.currentProgram, null, 2)}

کتابخانه حرکات موجود:
${catalog}

دستورالعمل اصلاح دقیق:
1. فقط بخش‌های مرتبط با درخواست کاربر را تغییر بده و بقیه روزها و حرکات سالم و مناسب برنامه را تا حد امکان دست‌نخورده نگه دار (مگر درخواست تغییر کل تقسیم‌بندی یا روزها باشد).
2. اگر کاربر از درد یا آسیب جدیدی صحبت کرد (مثلاً کمر درد یا شانه درد)، حرکات پرریسک را حذف/جایگزین کن، دلیل علمی تغییر را توضیح بده و هشدار ایمنی و توصیه مشورت پزشکی را در safety_conflict_warning و safety_warnings اضافه کن.
3. اگر درخواست کاربر با ایمنی یا هدفش در تعارض است (مثلاً تمرین بسیار سنگین روی مفصل آسیب‌دیده)، محترمانه توضیح بده و نسخه ایمن‌تر ارائه بده.
4. muscle_coverage و fitt_vp را با تغییرات جدید همگام و به‌روز کن.
5. در change_summary یک خلاصه کوتاه و دقیق (مثلاً ۱ تا ۲ جمله) از تغییرات انجام‌شده بنویس.
6. در assistant_reply با لحن طبیعی، حرفه‌ای و انگیزشی فارسی به کاربر توضیح بده چه تغییری دادی و چرا.
`;

  const parsed = await callActiveAiJson<{
    assistant_reply?: string;
    change_summary?: string;
    change_reason?: string;
    safety_conflict_warning?: string;
    program?: Partial<AiGeneratedProgramData>;
  }>({
    target,
    systemInstruction: COACH_SYSTEM_INSTRUCTION,
    userPrompt: prompt,
    geminiSchema: MODIFICATION_RESPONSE_SCHEMA,
    nonGeminiSchemaGuide: NON_GEMINI_MODIFICATION_JSON_GUIDE,
  });

  if (!parsed.program) {
    throw new CoachApiError('نسخه اصلاح‌شده ناقص بود. لطفاً دوباره امتحان کنید.', 502);
  }

  const normalizedProgram = normalizeGeneratedProgram(parsed.program, params.profile);
  const safetyConflictWarning =
    redFlags.hasRedFlags && !parsed.safety_conflict_warning
      ? redFlags.adviceText
      : String(parsed.safety_conflict_warning || '');

  return {
    assistantReply: String(
      parsed.assistant_reply || 'تغییرات درخواستی شما روی برنامه تمرینی اعمال شد.'
    ),
    changeSummary: String(parsed.change_summary || 'به‌روزرسانی برنامه بر اساس بازخورد شما'),
    changeReason: String(parsed.change_reason || 'تطبیق برنامه با نظر کاربر'),
    safetyConflictWarning,
    program: normalizedProgram,
  };
}
