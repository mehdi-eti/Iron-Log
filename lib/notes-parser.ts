import type {
  CalendarType,
  Exercise,
  ParsedNoteExercise,
  ParsedNoteResult,
  ParsedNoteSet,
  TrainingDay,
  WeightUnit,
  WorkoutSession,
} from '@/types/ironlog';
import { formatDate, getTodayISO, jalaliStringToISO, toEnglishDigits } from './jalali';
import { convertFromKg, convertToKg } from './fitness-math';

/**
 * Generates a crisp, readable iPhone Apple Notes workout template
 * with optional previous session hints so the user knows target weights at the gym.
 */
export function generateAppleNoteText(params: {
  day: TrainingDay;
  isoDate?: string;
  calendarType?: CalendarType;
  unit?: WeightUnit;
  sessions?: WorkoutSession[];
}): string {
  const {
    day,
    isoDate = getTodayISO(),
    calendarType = 'jalali',
    unit = 'kg',
    sessions = [],
  } = params;
  // Use Latin digits in Apple Notes template so typing weights on iOS keypad is effortless
  const formattedDate = formatDate(isoDate, calendarType, 'en', 'numeric');

  const prevHintMap = new Map<number, { weight: number; reps: number }>();
  if (sessions.length > 0) {
    for (const pe of day.exercises) {
      for (const sess of sessions) {
        const working = sess.sets.filter(
          (st) => st.exercise_id === pe.exercise_id && st.set_type !== 'warmup' && st.reps > 0
        );
        if (working.length > 0) {
          let best = working[0];
          for (const st of working) {
            if (st.weight_kg > best.weight_kg || (st.weight_kg === best.weight_kg && st.reps > best.reps)) {
              best = st;
            }
          }
          prevHintMap.set(pe.exercise_id, {
            weight: convertFromKg(best.weight_kg, unit),
            reps: best.reps,
          });
          break;
        }
      }
    }
  }

  const lines: string[] = [
    `تمرین امروز – ${day.name}`,
    `تاریخ: ${formattedDate}`,
    '',
  ];

  day.exercises.forEach((pe, idx) => {
    const exName = pe.exercise?.name_fa ?? `حرکت ${idx + 1}`;
    const targetReps = toEnglishDigits(pe.target_reps || '8-12');
    const setsCount = Math.max(1, pe.target_sets || 3);
    const prev = prevHintMap.get(pe.exercise_id);
    const hintSuffix = prev
      ? ` (هدف: ${setsCount}×${targetReps} | قبلی: ${prev.weight}×${prev.reps})`
      : ` (هدف: ${setsCount}×${targetReps})`;
    lines.push(`${idx + 1}. ${exName}${hintSuffix}`);
    for (let s = 1; s <= setsCount; s++) {
      lines.push(`ست ${s}: وزنه: ____ | تکرار: ____`);
    }
    lines.push('');
  });

  return lines.join('\n').trim();
}

function normalizeName(str: string): string {
  return toEnglishDigits(str)
    .toLowerCase()
    .replace(/[\(\)\[\].,:;\-–—_]/g, ' ')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchExercise(
  rawTitle: string,
  exercises: Exercise[]
): { id: number | null; name: string | null; confidence: 'exact' | 'fuzzy' | 'unmatched' } {
  const cleanTitle = normalizeName(
    rawTitle
      .replace(/\((?:هدف|قبلی).*?\)/g, '')
      .replace(/^\d+[\.\)\-\s]+/, '')
  );

  if (!cleanTitle) {
    return { id: null, name: null, confidence: 'unmatched' };
  }

  // Exact Persian or English match
  for (const ex of exercises) {
    if (normalizeName(ex.name_fa) === cleanTitle || normalizeName(ex.name_en) === cleanTitle) {
      return { id: ex.id, name: ex.name_fa, confidence: 'exact' };
    }
  }

  // Substring / token overlap fuzzy match
  let bestScore = 0;
  let bestEx: Exercise | null = null;
  const titleTokens = cleanTitle.split(' ').filter((t) => t.length > 1);

  for (const ex of exercises) {
    const faNorm = normalizeName(ex.name_fa);
    const enNorm = normalizeName(ex.name_en);

    if (faNorm.includes(cleanTitle) || cleanTitle.includes(faNorm)) {
      return { id: ex.id, name: ex.name_fa, confidence: 'fuzzy' };
    }
    if (enNorm.includes(cleanTitle) || cleanTitle.includes(enNorm)) {
      return { id: ex.id, name: ex.name_fa, confidence: 'fuzzy' };
    }

    const faTokens = faNorm.split(' ');
    const enTokens = enNorm.split(' ');
    let overlap = 0;
    for (const t of titleTokens) {
      if (faTokens.includes(t) || enTokens.includes(t)) overlap++;
    }
    const score = titleTokens.length > 0 ? overlap / Math.max(titleTokens.length, faTokens.length) : 0;
    if (score > bestScore && score >= 0.45) {
      bestScore = score;
      bestEx = ex;
    }
  }

  if (bestEx) {
    return { id: bestEx.id, name: bestEx.name_fa, confidence: 'fuzzy' };
  }

  return { id: null, name: null, confidence: 'unmatched' };
}

/**
 * Parses pasted Apple Notes text into structured workout sets with explicit warnings/errors
 * for user confirmation before saving.
 */
export function parseAppleNoteText(
  rawText: string,
  exercises: Exercise[],
  defaultUnit: WeightUnit = 'kg'
): ParsedNoteResult {
  const text = toEnglishDigits(rawText).trim();
  const warnings: string[] = [];
  const errors: string[] = [];

  if (!text) {
    return {
      title: 'تمرین ثبت‌شده از نوت',
      detectedDateISO: null,
      detectedDateRaw: null,
      exercises: [],
      warnings: [],
      errors: ['متن نوت خالی است. لطفاً متن تمرین خود را از Apple Notes کپی و اینجا جای‌گذاری کنید.'],
    };
  }

  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let title = 'تمرین ثبت‌شده از نوت';
  let detectedDateISO: string | null = null;
  let detectedDateRaw: string | null = null;
  const parsedExercises: ParsedNoteExercise[] = [];
  let currentExercise: ParsedNoteExercise | null = null;

  for (const line of lines) {
    // Header title detection
    if (line.startsWith('تمرین امروز')) {
      const parts = line.split(/[–\-:]/);
      if (parts.length > 1 && parts[1].trim()) {
        title = parts.slice(1).join(' ').trim();
      }
      continue;
    }

    // Date line detection
    const dateMatch = line.match(/تاریخ\s*[:：]?\s*(\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2})/);
    if (dateMatch) {
      detectedDateRaw = dateMatch[1];
      const year = Number(dateMatch[1].slice(0, 4));
      if (year >= 1300 && year <= 1550) {
        detectedDateISO = jalaliStringToISO(dateMatch[1]);
      } else {
        detectedDateISO = dateMatch[1].replace(/\//g, '-');
      }
      if (!detectedDateISO) {
        warnings.push(`تاریخ «${dateMatch[1]}» قابل تبدیل نبود و تاریخ امروز جایگزین می‌شود.`);
      }
      continue;
    }

    // Set line detection:
    // Supports:
    // - "ست 1: وزنه: 60 | تکرار: 10"
    // - "ست 1: 60kg x 10" or "ست 1: 60 - 10" or "ست 1: 60/10" or "ست 1: 60 کیلو 10 تکرار"
    // - "60×10, 65×8, 70×6" or "60x10 | 65x8" (multiple sets on one line)
    // - "3×10 @ 60" or "3x10 60kg"
    const isSetLine =
      /^ست\s*\d+/i.test(line) ||
      /وزنه\s*[:：]/i.test(line) ||
      /^\d+(\.\d+)?\s*(kg|lb|کیلو|پوند)?\s*[x×\*]\s*\d+/i.test(line) ||
      /^\d+\s*[x×\*]\s*\d+\s*(@|با)\s*\d+/i.test(line);

    if (isSetLine) {
      if (!currentExercise) {
        warnings.push(`یک خط ست بدون عنوان حرکت پیدا شد: «${line}»`);
        continue;
      }

      const unit: WeightUnit =
        /(lb|lbs|پوند)/i.test(line) ? 'lb' : /(kg|کیلو)/i.test(line) ? 'kg' : defaultUnit;
      const isFailed = /(شکست|ناتمام|fail)/i.test(line);
      const isWarmup = /(گرم|warmup|warm-up)/i.test(line);

      // Check for shorthand "3x10 @ 60" (sets x reps @ weight)
      const setsRepsAtWeight = line.match(
        /^(\d+)\s*[x×\*]\s*(\d+)\s*(?:@|با|وزنه)\s*([0-9]+(?:\.[0-9]+)?)/i
      );
      if (setsRepsAtWeight) {
        const count = Math.min(20, Math.max(1, Number(setsRepsAtWeight[1])));
        const repsVal = Number(setsRepsAtWeight[2]);
        const weightVal = Number(setsRepsAtWeight[3]);
        for (let k = 0; k < count; k++) {
          currentExercise.sets.push({
            setNumber: currentExercise.sets.length + 1,
            weight: weightVal,
            reps: repsVal,
            unit,
            status: isFailed ? 'failed' : 'completed',
            set_type: isWarmup ? 'warmup' : 'normal',
            rawLine: line,
          });
        }
        continue;
      }

      // Check for multiple compact sets on one line (e.g. "60×10, 65×8, 70×6")
      const multiMatches = Array.from(
        line.matchAll(/([0-9]+(?:\.[0-9]+)?)\s*(?:kg|lb|کیلو|پوند)?\s*[x×\*]\s*([0-9]+)/gi)
      );
      if (multiMatches.length > 1 && !/وزنه\s*[:：]/i.test(line)) {
        for (const m of multiMatches) {
          currentExercise.sets.push({
            setNumber: currentExercise.sets.length + 1,
            weight: Number(m[1]),
            reps: Number(m[2]),
            unit,
            status: isFailed ? 'failed' : 'completed',
            set_type: isWarmup ? 'warmup' : 'normal',
            rawLine: line,
          });
        }
        continue;
      }

      const setNumMatch = line.match(/^ست\s*(\d+)/);
      const setNumber = setNumMatch ? Number(setNumMatch[1]) : currentExercise.sets.length + 1;

      let weight: number | null = null;
      let reps: number | null = null;
      let warning: string | undefined;

      // Pattern 1: وزنه: X | تکرار: Y
      const structuredWeight = line.match(/وزنه\s*[:：]\s*([0-9]+(?:\.[0-9]+)?|_+|[-—]+)/);
      const structuredReps = line.match(/تکرار\s*[:：]\s*([0-9]+|_+|[-—]+)/);

      if (structuredWeight || structuredReps) {
        if (structuredWeight && /^[0-9]+(?:\.[0-9]+)?$/.test(structuredWeight[1])) {
          weight = Number(structuredWeight[1]);
        }
        if (structuredReps && /^[0-9]+$/.test(structuredReps[1])) {
          reps = Number(structuredReps[1]);
        }
      } else if (multiMatches.length === 1) {
        // Pattern 2: "60 x 8" or "60kg × 10"
        weight = Number(multiMatches[0][1]);
        reps = Number(multiMatches[0][2]);
      } else {
        // Pattern 3: "ست 1: 60 کیلو 10 تکرار" or "ست 1: 60 / 10" or "ست 1: 60 10"
        const afterLabel = line.replace(/^ست\s*\d+\s*[:：\-]?\s*/, '');
        const pairMatch = afterLabel.match(
          /([0-9]+(?:\.[0-9]+)?)\s*(?:kg|lb|کیلو|پوند)?\s*(?:[\/\-\|،,\s]|در|تکرار)\s*([0-9]+)/i
        );
        if (pairMatch) {
          weight = Number(pairMatch[1]);
          reps = Number(pairMatch[2]);
        }
      }

      if (weight === null && reps === null) {
        warning = 'وزنه و تکرار این ست هنوز پر نشده است (____).';
      } else if (weight === null) {
        warning = 'مقدار وزنه مشخص نیست.';
      } else if (reps === null) {
        warning = 'تعداد تکرار مشخص نیست.';
      } else if (weight > 450 && unit === 'kg') {
        warning = 'وزنه بسیار بالا به نظر می‌رسد؛ لطفاً بررسی کنید.';
      } else if (reps <= 0 || reps > 100) {
        warning = 'تعداد تکرار غیرمعمول است؛ لطفاً بررسی کنید.';
      }

      const parsedSet: ParsedNoteSet = {
        setNumber,
        weight,
        reps,
        unit,
        status: isFailed ? 'failed' : 'completed',
        set_type: isWarmup ? 'warmup' : 'normal',
        rawLine: line,
        warning,
      };
      if (warning) {
        warnings.push(`${currentExercise.rawTitle} - ست ${setNumber}: ${warning}`);
      }
      currentExercise.sets.push(parsedSet);
      continue;
    }

    // Exercise heading line: e.g. "1. پرس سینه هالتر (هدف: 3×8-12 | قبلی: 60×10)" or "پرس سینه هالتر"
    const cleanedHeading = line
      .replace(/^\d+[\.\)\-\s]+/, '')
      .replace(/\((?:هدف|قبلی).*?\)/g, '')
      .trim();

    if (cleanedHeading) {
      const matched = matchExercise(cleanedHeading, exercises);
      if (matched.confidence === 'unmatched') {
        warnings.push(`حرکت «${cleanedHeading}» در کتابخانه پیدا نشد؛ لطفاً حرکت معادل را انتخاب کنید.`);
      }
      currentExercise = {
        rawTitle: cleanedHeading,
        matchedExerciseId: matched.id,
        matchedExerciseName: matched.name,
        confidence: matched.confidence,
        sets: [],
      };
      parsedExercises.push(currentExercise);
    }
  }

  if (parsedExercises.length === 0) {
    errors.push('هیچ حرکتی در متن نوت شناسایی نشد. مطمئن شوید فرمت نوت شامل نام حرکت و خطوط ست است.');
  }

  const totalValidSets = parsedExercises.reduce(
    (acc, ex) => acc + ex.sets.filter((s) => s.weight !== null && s.reps !== null).length,
    0
  );

  if (parsedExercises.length > 0 && totalValidSets === 0) {
    errors.push('هیچ ست دارای وزنه و تکرار معتبر در متن یافت نشد.');
  }

  return {
    title,
    detectedDateISO,
    detectedDateRaw,
    exercises: parsedExercises,
    warnings,
    errors,
  };
}

export function normalizeParsedSetToKg(weight: number, unit: WeightUnit): number {
  return convertToKg(weight, unit);
}
