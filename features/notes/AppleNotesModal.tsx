'use client';

import React, { useMemo, useState } from 'react';
import {
  Copy,
  Share2,
  ExternalLink,
  ClipboardPaste,
  CheckCircle2,
  AlertTriangle,
  Save,
  Trash2,
  X,
  NotebookText,
  Flame,
  Upload,
  Plus,
} from 'lucide-react';
import type {
  BootstrapPayload,
  ParsedNoteResult,
  SetType,
  TrainingDay,
  WeightUnit,
} from '@/types/ironlog';
import {
  generateAppleNoteText,
  normalizeParsedSetToKg,
  parseAppleNoteText,
} from '@/lib/notes-parser';
import { formatDate, formatNumber, getTodayISO } from '@/lib/jalali';
import { useToast } from '@/components/shared/ToastProvider';
import { DatePickerField } from '@/components/shared/DatePickerField';

interface AppleNotesModalProps {
  isOpen: boolean;
  onClose: () => void;
  day: TrainingDay | null;
  defaultDateISO: string;
  initialMode?: 'generate' | 'parse';
  data: BootstrapPayload;
  onRefreshData: (nextData: BootstrapPayload) => void;
  onApplyToWorkout?: (parsed: ParsedNoteResult, rawText: string) => void;
  onSavedToHistory?: (firstExerciseId: number | null) => void;
}

export function AppleNotesModal({
  isOpen,
  onClose,
  day,
  defaultDateISO,
  initialMode = 'generate',
  data,
  onRefreshData,
  onApplyToWorkout,
  onSavedToHistory,
}: AppleNotesModalProps) {
  const { showToast, confirmAction } = useToast();
  const { profile, exercises, notes, sessions } = data;

  const [mode, setMode] = useState<'generate' | 'parse'>(day ? initialMode : 'parse');
  const [noteDateISO, setNoteDateISO] = useState<string>(defaultDateISO || getTodayISO());
  const [editedText, setEditedText] = useState<string | null>(null);

  const [pastedText, setPastedText] = useState<string>('');
  const [parsedResult, setParsedResult] = useState<ParsedNoteResult | null>(null);
  const [savingParsed, setSavingParsed] = useState(false);

  const generatedText = useMemo(() => {
    if (editedText !== null) return editedText;
    if (!day) return '';
    return generateAppleNoteText({
      day,
      isoDate: noteDateISO,
      calendarType: profile.calendar_type,
      unit: profile.unit,
      sessions,
    });
  }, [editedText, day, noteDateISO, profile.calendar_type, profile.unit, sessions]);

  const dayNotesArchive = useMemo(() => {
    if (!day) return [];
    return notes.filter((n) => n.training_day_id === day.id);
  }, [notes, day]);

  if (!isOpen) return null;

  const copyNote = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast('متن نوت کپی شد! آماده جای‌گذاری در Apple Notes.', 'success');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast('متن نوت کپی شد.', 'success');
    }
  };

  const shareNote = async () => {
    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        await navigator.share({
          title: `تمرین ${day?.name ?? 'روزانه'}`,
          text: generatedText,
        });
        showToast('نوت به اشتراک گذاشته شد.', 'success');
        return;
      } catch {
        // User cancelled or unsupported
      }
    }
    await copyNote(generatedText);
  };

  const openInAppleNotes = async () => {
    await copyNote(generatedText);
    const link = document.createElement('a');
    link.href = 'mobilenotes://';
    link.click();
    showToast('نوت کپی شد؛ اگر برنامه Notes باز نشد، متن را در Apple Notes پیست کنید.', 'info');
  };

  const saveGeneratedNote = async () => {
    if (!generatedText.trim() || !day) return;
    try {
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          training_day_id: day.id,
          title: `تمرین – ${day.name}`,
          content: generatedText,
          note_date: noteDateISO,
          parsed_status: 'generated',
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onRefreshData(json);
      showToast('نوت این روز در آرشیو ذخیره شد.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ذخیره نوت', 'error');
    }
  };

  const analyzeRawText = (raw: string) => {
    const res = parseAppleNoteText(raw, exercises, profile.unit);
    setParsedResult(res);
    if (res.detectedDateISO) {
      setNoteDateISO(res.detectedDateISO);
    }
    if (res.errors.length > 0) {
      showToast('در متن واردشده مواردی نیازمند بررسی وجود دارد.', 'warning');
    } else if (res.warnings.length > 0) {
      showToast('نوت تحلیل شد؛ لطفاً هشدارها را تایید یا اصلاح کنید.', 'info');
    } else {
      showToast('نوت با موفقیت تحلیل شد و آماده ثبت است.', 'success');
    }
  };

  const handleAnalyzePastedNote = () => {
    analyzeRawText(pastedText);
  };

  const handleNoteFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const content = await file.text();
      setPastedText(content);
      analyzeRawText(content);
    } catch {
      showToast('امکان خواندن این فایل وجود نداشت.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleReadFromClipboard = async () => {
    try {
      if (!navigator.clipboard?.readText) {
        showToast('متن را داخل کادر زیر Paste کنید.', 'info');
        return;
      }
      const clip = await navigator.clipboard.readText();
      if (!clip.trim()) {
        showToast('کلیپ‌بورد خالی است.', 'warning');
        return;
      }
      setPastedText(clip);
      analyzeRawText(clip);
    } catch {
      showToast('دسترسی به کلیپ‌بورد مسدود است؛ متن را دستی در کادر Paste کنید.', 'info');
    }
  };

  const updateParsedExerciseMatch = (exIdx: number, exerciseId: number) => {
    if (!parsedResult) return;
    const found = exercises.find((e) => e.id === exerciseId);
    setParsedResult({
      ...parsedResult,
      exercises: parsedResult.exercises.map((ex, idx) =>
        idx === exIdx
          ? {
              ...ex,
              matchedExerciseId: found?.id ?? null,
              matchedExerciseName: found?.name_fa ?? null,
              confidence: found ? 'exact' : 'unmatched',
            }
          : ex
      ),
    });
  };

  const updateParsedSetValue = (
    exIdx: number,
    setIdx: number,
    field: 'weight' | 'reps' | 'unit' | 'set_type',
    val: string
  ) => {
    if (!parsedResult) return;
    setParsedResult({
      ...parsedResult,
      exercises: parsedResult.exercises.map((ex, i) =>
        i !== exIdx
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((s, si) => {
                if (si !== setIdx) return s;
                if (field === 'unit') return { ...s, unit: val as WeightUnit };
                if (field === 'set_type') return { ...s, set_type: val as SetType };
                const num = val === '' ? null : Number(val);
                return {
                  ...s,
                  [field]: num,
                  warning: undefined,
                };
              }),
            }
      ),
    });
  };

  const addParsedSet = (exIdx: number) => {
    if (!parsedResult) return;
    setParsedResult({
      ...parsedResult,
      exercises: parsedResult.exercises.map((ex, i) => {
        if (i !== exIdx) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              setNumber: ex.sets.length + 1,
              weight: last?.weight ?? (profile.unit === 'kg' ? 20 : 45),
              reps: last?.reps ?? 10,
              unit: last?.unit ?? profile.unit,
              status: 'completed',
              set_type: 'normal',
              rawLine: '',
            },
          ],
        };
      }),
    });
  };

  const removeParsedSet = (exIdx: number, setIdx: number) => {
    if (!parsedResult) return;
    setParsedResult({
      ...parsedResult,
      exercises: parsedResult.exercises.map((ex, i) =>
        i !== exIdx ? ex : { ...ex, sets: ex.sets.filter((_, si) => si !== setIdx) }
      ),
    });
  };

  const handleSaveParsedWorkout = async () => {
    if (!parsedResult) return;

    const unmatched = parsedResult.exercises.filter((e) => !e.matchedExerciseId);
    if (unmatched.length > 0) {
      showToast('برای همه حرکات، معادل آن‌ها را از لیست انتخاب کنید.', 'error');
      return;
    }

    const setsPayload: {
      exercise_id: number;
      set_number: number;
      weight_kg: number;
      reps: number;
      status: 'completed' | 'incomplete' | 'failed';
      set_type: SetType;
    }[] = [];

    let skippedCount = 0;
    for (const ex of parsedResult.exercises) {
      ex.sets.forEach((st, idx) => {
        if (st.weight !== null && st.reps !== null && st.reps > 0) {
          setsPayload.push({
            exercise_id: ex.matchedExerciseId!,
            set_number: idx + 1,
            weight_kg: normalizeParsedSetToKg(st.weight, st.unit),
            reps: st.reps,
            status: st.status,
            set_type: st.set_type === 'warmup' ? 'warmup' : 'normal',
          });
        } else {
          skippedCount++;
        }
      });
    }

    if (setsPayload.length === 0) {
      showToast('هیچ ست معتبری برای ثبت وجود ندارد.', 'error');
      return;
    }

    if (skippedCount > 0 || parsedResult.warnings.length > 0) {
      const ok = await confirmAction({
        title: 'تأیید ثبت نتایج استخراج‌شده',
        message:
          skippedCount > 0
            ? `${formatNumber(setsPayload.length, profile.number_locale)} ست معتبر ثبت و ${formatNumber(
                skippedCount,
                profile.number_locale
              )} ست ناقص نادیده گرفته می‌شوند. ادامه می‌دهید؟`
            : `${formatNumber(setsPayload.length, profile.number_locale)} ست در تاریخ ${formatDate(
                parsedResult.detectedDateISO || noteDateISO,
                profile.calendar_type,
                profile.number_locale
              )} ثبت شود؟`,
        confirmLabel: 'تأیید و ثبت در تاریخچه',
      });
      if (!ok) return;
    }

    setSavingParsed(true);
    try {
      const res = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          program_id: day?.program_id ?? null,
          training_day_id: day?.id ?? null,
          day_name: day?.name || parsedResult.title || 'تمرین از Apple Notes',
          session_date: parsedResult.detectedDateISO || noteDateISO,
          notes: 'ثبت‌شده از متن Apple Notes',
          sets: setsPayload,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);

      await fetch('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          training_day_id: day?.id ?? null,
          title: `تمرین – ${day?.name || parsedResult.title || 'نوت'}`,
          content: pastedText,
          note_date: parsedResult.detectedDateISO || noteDateISO,
          parsed_status: 'imported',
        }),
      });

      const refreshed = await fetch('/api/bootstrap').then((r) => r.json());
      onRefreshData(refreshed);
      const firstExId = setsPayload[0]?.exercise_id ?? null;
      setParsedResult(null);
      setPastedText('');
      showToast('تمرین با موفقیت از نوت ثبت و در صفحه پیشرفت ذخیره شد!', 'success');
      onClose();
      onSavedToHistory?.(firstExId);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ثبت تمرین', 'error');
    } finally {
      setSavingParsed(false);
    }
  };

  const handleDeleteNote = async (id: number) => {
    try {
      const res = await fetch(`/api/notes/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onRefreshData(json);
      showToast('نوت حذف شد.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا', 'error');
    }
  };

  const sampleExName = day?.exercises[0]?.exercise?.name_fa || 'پرس سینه هالتر';

  const handleApplyToWorkout = () => {
    if (!parsedResult || !onApplyToWorkout) return;
    const unmatched = parsedResult.exercises.filter((e) => !e.matchedExerciseId);
    if (unmatched.length > 0) {
      showToast('برای همه حرکات، معادل آن‌ها را از لیست انتخاب کنید.', 'error');
      return;
    }
    onApplyToWorkout(parsedResult, pastedText);
    setParsedResult(null);
    setPastedText('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-3xl max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#131720] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft)] flex items-center justify-center shrink-0">
              <NotebookText className="w-5 h-5 text-[var(--accent)]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">
                نوت باشگاه (Apple Notes){day ? ` — ${day.name}` : ''}
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                {day
                  ? `نوت آماده برای بردن به باشگاه (${formatNumber(day.exercises.length, profile.number_locale)} حرکت) یا پیست نتایج برگشتی`
                  : 'پیست نوت تکمیل‌شده از باشگاه و تبدیل خودکار به ست‌های تمرین'}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="بستن مودال نوت"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        {day && (
          <div className="px-5 pt-4">
            <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setMode('generate')}
                className={`min-h-[40px] px-3 rounded-xl text-xs font-bold transition-colors ${
                  mode === 'generate'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                گرفتن نوت برای باشگاه
              </button>
              <button
                type="button"
                onClick={() => setMode('parse')}
                className={`min-h-[40px] px-3 rounded-xl text-xs font-bold transition-colors ${
                  mode === 'parse'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                وارد کردن نتایج از نوت
              </button>
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {mode === 'generate' && day ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">روز انتخاب‌شده</div>
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white mt-0.5">
                    {day.name}
                  </div>
                </div>

                <div>
                  <span className="text-xs font-semibold text-slate-500 block mb-1">
                    تاریخ نوت
                  </span>
                  <DatePickerField
                    value={noteDateISO}
                    onChange={(iso) => {
                      setNoteDateISO(iso);
                      setEditedText(null);
                    }}
                    calendarType={profile.calendar_type}
                    locale={profile.number_locale}
                  />
                </div>
              </div>

              <textarea
                rows={11}
                value={generatedText}
                onChange={(e) => setEditedText(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0E14] p-4 text-sm leading-relaxed font-medium focus:outline-none focus:border-[var(--accent)]"
              />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={() => copyNote(generatedText)}
                  className="min-h-[44px] px-3 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-xs flex items-center justify-center gap-1.5"
                >
                  <Copy className="w-4 h-4" />
                  <span>کپی نوت</span>
                </button>
                <button
                  type="button"
                  onClick={shareNote}
                  className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 hover:border-[var(--accent)]"
                >
                  <Share2 className="w-4 h-4" />
                  <span>اشتراک‌گذاری</span>
                </button>
                <button
                  type="button"
                  onClick={openInAppleNotes}
                  className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 hover:border-[var(--accent)]"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>باز کردن در Notes</span>
                </button>
                <button
                  type="button"
                  onClick={saveGeneratedNote}
                  className="min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 hover:border-[var(--accent)]"
                >
                  <Save className="w-4 h-4" />
                  <span>ذخیره در آرشیو</span>
                </button>
              </div>

              {dayNotesArchive.length > 0 && (
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="text-xs font-extrabold text-slate-600 dark:text-slate-300">
                    آرشیو نوت‌های «{day.name}»
                  </div>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {dayNotesArchive.map((n) => (
                      <div
                        key={n.id}
                        className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-bold text-slate-900 dark:text-white">
                            {formatDate(n.note_date, profile.calendar_type, profile.number_locale)}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {n.parsed_status === 'imported' ? 'ثبت‌شده' : 'ساخته‌شده'}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => copyNote(n.content)}
                            aria-label="کپی نوت"
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteNote(n.id)}
                            aria-label="حذف نوت"
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-rose-500 hover:bg-rose-500/10"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  متن یا فایل نوت باشگاه{day ? ` «${day.name}»` : ''} را آپلود یا پیست کنید
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="min-h-[34px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:border-[var(--accent)]">
                    <Upload className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>آپلود فایل نوت (.txt)</span>
                    <input
                      type="file"
                      accept=".txt,.md,text/plain,text/markdown"
                      onChange={handleNoteFileUpload}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleReadFromClipboard}
                    className="min-h-[34px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold flex items-center gap-1.5 hover:border-[var(--accent)]"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>چسباندن از کلیپ‌بورد</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPastedText(
                        `تمرین امروز – ${day?.name ?? 'تمرین روزانه'}\nتاریخ: 1405/09/07\n\n1. ${sampleExName}\nست 1: وزنه: 40 | تکرار: 10 (گرم‌کردن)\nست 2: وزنه: 70 | تکرار: 8\nست 3: وزنه: 75 | تکرار: 6`
                      )
                    }
                    className="text-xs font-bold text-[var(--accent)] hover:underline px-1"
                  >
                    نمونه
                  </button>
                </div>
              </div>

              <textarea
                rows={6}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder={`متن کپی‌شده از Apple Notes را اینجا جای‌گذاری کنید یا فایل .txt آپلود کنید...\nمثلاً:\n1. ${sampleExName}\nست 1: وزنه: 60 | تکرار: 10\nیا: 60×10, 65×8, 70×6`}
                className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0E14] p-4 text-sm leading-relaxed"
              />

              <button
                type="button"
                onClick={handleAnalyzePastedNote}
                className="w-full min-h-[46px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-sm flex items-center justify-center gap-2"
              >
                <ClipboardPaste className="w-4 h-4" />
                <span>تحلیل و استخراج ست‌ها و وزنه‌ها</span>
              </button>

              {parsedResult && (
                <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
                    <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {formatNumber(parsedResult.exercises.length, profile.number_locale)} حرکت و{' '}
                      {formatNumber(
                        parsedResult.exercises.reduce(
                          (acc, ex) =>
                            acc + ex.sets.filter((s) => s.weight !== null && s.reps !== null).length,
                          0
                        ),
                        profile.number_locale
                      )}{' '}
                      ست آماده ثبت
                    </div>
                    <div className="w-full sm:w-52">
                      <DatePickerField
                        value={noteDateISO}
                        onChange={(iso) => {
                          setNoteDateISO(iso);
                          if (parsedResult) {
                            setParsedResult({ ...parsedResult, detectedDateISO: iso });
                          }
                        }}
                        calendarType={profile.calendar_type}
                        locale={profile.number_locale}
                      />
                    </div>
                  </div>

                  {parsedResult.errors.length > 0 && (
                    <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 space-y-1">
                      {parsedResult.errors.map((err, i) => (
                        <div key={i} className="flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{err}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {parsedResult.warnings.length > 0 && (
                    <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-500 space-y-1">
                      <div className="font-bold">موارد نیازمند بررسی:</div>
                      {parsedResult.warnings.map((w, i) => (
                        <div key={i}>• {w}</div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-3 max-h-64 overflow-y-auto">
                    {parsedResult.exercises.map((ex, exIdx) => (
                      <div
                        key={exIdx}
                        className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 space-y-2.5"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="text-xs font-bold text-slate-900 dark:text-white">
                            {ex.rawTitle}
                          </div>
                          <select
                            value={ex.matchedExerciseId ?? ''}
                            onChange={(e) => updateParsedExerciseMatch(exIdx, Number(e.target.value))}
                            className="min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs font-bold"
                          >
                            <option value="">انتخاب حرکت از کتابخانه...</option>
                            {exercises.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.name_fa}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          {ex.sets.map((st, sIdx) => (
                            <div key={sIdx} className="grid grid-cols-12 gap-1.5 items-center text-xs">
                              <button
                                type="button"
                                onClick={() =>
                                  updateParsedSetValue(
                                    exIdx,
                                    sIdx,
                                    'set_type',
                                    st.set_type === 'warmup' ? 'normal' : 'warmup'
                                  )
                                }
                                title="تغییر نوع ست (اصلی / گرم‌کردن)"
                                className={`col-span-3 min-h-[36px] px-1.5 rounded-lg font-bold flex items-center justify-center gap-1 border ${
                                  st.set_type === 'warmup'
                                    ? 'border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200'
                                }`}
                              >
                                {st.set_type === 'warmup' && <Flame className="w-3 h-3" />}
                                <span>{st.set_type === 'warmup' ? 'گرم‌کردن' : `ست ${formatNumber(sIdx + 1, profile.number_locale)}`}</span>
                              </button>
                              <input
                                type="number"
                                inputMode="decimal"
                                placeholder="وزنه"
                                value={st.weight ?? ''}
                                onChange={(e) =>
                                  updateParsedSetValue(exIdx, sIdx, 'weight', e.target.value)
                                }
                                className="col-span-3 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 text-center font-mono-num"
                              />
                              <input
                                type="number"
                                inputMode="numeric"
                                placeholder="تکرار"
                                value={st.reps ?? ''}
                                onChange={(e) =>
                                  updateParsedSetValue(exIdx, sIdx, 'reps', e.target.value)
                                }
                                className="col-span-3 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 text-center font-mono-num"
                              />
                              <select
                                value={st.unit}
                                onChange={(e) =>
                                  updateParsedSetValue(exIdx, sIdx, 'unit', e.target.value)
                                }
                                className="col-span-2 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-1 text-xs"
                              >
                                <option value="kg">kg</option>
                                <option value="lb">lb</option>
                              </select>
                              <button
                                type="button"
                                aria-label="حذف ست"
                                onClick={() => removeParsedSet(exIdx, sIdx)}
                                className="col-span-1 min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => addParsedSet(exIdx)}
                          className="text-[11px] font-bold text-[var(--accent)] hover:underline inline-flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>افزودن ست</span>
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      disabled={savingParsed || parsedResult.errors.length > 0}
                      onClick={handleSaveParsedWorkout}
                      className="flex-1 min-h-[48px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{savingParsed ? 'در حال ثبت...' : 'ذخیره در تاریخچه و صفحه پیشرفت'}</span>
                    </button>
                    {onApplyToWorkout && (
                      <button
                        type="button"
                        disabled={parsedResult.errors.length > 0}
                        onClick={handleApplyToWorkout}
                        className="flex-1 min-h-[48px] rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:border-[var(--accent)] font-extrabold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        <ClipboardPaste className="w-4 h-4 text-[var(--accent)]" />
                        <span>بارگذاری در فرم برای ویرایش دستی</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
