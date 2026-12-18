'use client';

import React, { useState } from 'react';
import {
  Download,
  Upload,
  FileSpreadsheet,
  RotateCcw,
  Save,
  Smartphone,
  Volume2,
  Vibrate,
} from 'lucide-react';
import type {
  AccentTheme,
  BootstrapPayload,
  CalendarType,
  ExperienceLevel,
  NumberLocale,
  ThemeMode,
  WeightUnit,
} from '@/types/ironlog';
import { PWAInstallButton } from '@/components/shared/PwaSupport';
import { useToast } from '@/components/shared/ToastProvider';
import { AiProvidersPanel } from './AiProvidersPanel';

interface SettingsViewProps {
  data: BootstrapPayload;
  onRefreshData: (nextData: BootstrapPayload) => void;
}

export function SettingsView({ data, onRefreshData }: SettingsViewProps) {
  const { showToast, confirmAction } = useToast();
  const { profile } = data;

  const [name, setName] = useState(profile.name);
  const [age, setAge] = useState(String(profile.age ?? 26));
  const [weightKg, setWeightKg] = useState(String(profile.weight_kg));
  const [heightCm, setHeightCm] = useState(String(profile.height_cm));
  const [weeklyDays, setWeeklyDays] = useState(profile.weekly_days);
  const [experience, setExperience] = useState<ExperienceLevel>(profile.experience_level);
  const [unit, setUnit] = useState<WeightUnit>(profile.unit);
  const [numberLocale, setNumberLocale] = useState<NumberLocale>(profile.number_locale);
  const [calendarType, setCalendarType] = useState<CalendarType>(profile.calendar_type);
  const [theme, setTheme] = useState<ThemeMode>(profile.theme);
  const [accent, setAccent] = useState<AccentTheme>(profile.accent);
  const [defaultRest, setDefaultRest] = useState(profile.default_rest_sec);
  const [soundEnabled, setSoundEnabled] = useState(profile.sound_enabled);
  const [hapticEnabled, setHapticEnabled] = useState(profile.haptic_enabled);
  const [saving, setSaving] = useState(false);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim() || 'ورزشکار آیرون‌لاگ',
          age: Number(age) || null,
          weight_kg: Number(weightKg) || 75,
          height_cm: Number(heightCm) || 175,
          weekly_days: weeklyDays,
          experience_level: experience,
          unit,
          number_locale: numberLocale,
          calendar_type: calendarType,
          theme,
          accent,
          default_rest_sec: defaultRest,
          sound_enabled: soundEnabled,
          haptic_enabled: hapticEnabled,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onRefreshData(json);
      showToast('تنظیمات با موفقیت ذخیره شد.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ذخیره تنظیمات', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const ok = await confirmAction({
        title: 'بازیابی فایل پشتیبان',
        message: 'همه داده‌های فعلی با داده‌های فایل پشتیبان جایگزین می‌شوند. ادامه می‌دهید؟',
        confirmLabel: 'تأیید و بازیابی',
      });
      if (!ok) return;

      const res = await fetch('/api/backup/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onRefreshData(json);
      showToast('پشتیبان با موفقیت بازیابی شد!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'فایل پشتیبان نامعتبر است.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleResetAll = async () => {
    const ok = await confirmAction({
      title: 'بازنشانی کامل داده‌ها',
      message:
        'همه جلسات، رکوردها، اهداف و برنامه‌های شخصی پاک شده و دیتای اولیه بازیابی می‌شود. پیشنهاد می‌شود ابتدا خروجی JSON بگیرید.',
      confirmLabel: 'پاکسازی و بازنشانی',
      destructive: true,
    });
    if (!ok) return;

    try {
      const res = await fetch('/api/backup/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: 'RESET_IRONLOG' }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onRefreshData(json);
      showToast('دیتابیس به حالت اولیه بازنشانی شد.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در بازنشانی', 'error');
    }
  };

  return (
    <div className="w-full space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">تنظیمات و پشتیبان‌گیری</h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          شخصی‌سازی واحدها، تقویم، تم، تایمر، کلیدهای هوش مصنوعی، نصب PWA و مدیریت فایل پشتیبان SQLite
        </p>
      </div>

      <AiProvidersPanel
        providers={data.aiProviders ?? []}
        hasEnvGeminiKey={Boolean(data.hasEnvGeminiKey)}
        onRefreshData={onRefreshData}
      />

      <form onSubmit={handleSaveSettings} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] p-5 sm:p-6 space-y-5">
          <h2 className="text-base font-extrabold">مشخصات فردی و نمایش</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-semibold text-slate-500">نام</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-500">سطح تجربه</span>
              <select
                value={experience}
                onChange={(e) => setExperience(e.target.value as ExperienceLevel)}
                className="mt-1 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm"
              >
                <option value="beginner">مبتدی</option>
                <option value="intermediate">متوسط</option>
                <option value="advanced">پیشرفته</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-500">سن</span>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="mt-1 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm font-mono-num"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-slate-500">وزن (kg) / قد (cm)</span>
              <div className="mt-1 grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="0.5"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm font-mono-num"
                />
                <input
                  type="number"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm font-mono-num"
                />
              </div>
            </label>
          </div>

          <div>
            <span className="text-xs font-semibold text-slate-500 block mb-1.5">
              هدف تعداد روز تمرین در هفته
            </span>
            <div className="grid grid-cols-6 gap-1.5">
              {[2, 3, 4, 5, 6, 7].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setWeeklyDays(d)}
                  className={`min-h-[40px] rounded-xl text-xs font-mono-num font-bold border transition-colors ${
                    weeklyDays === d
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {d} روز
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <span className="text-xs text-slate-500 block mb-1.5">واحد وزنه</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(['kg', 'lb'] as WeightUnit[]).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUnit(u)}
                    className={`min-h-[40px] rounded-xl text-xs font-bold border ${
                      unit === u
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {u === 'kg' ? 'کیلو' : 'پوند'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-xs text-slate-500 block mb-1.5">نمایش اعداد</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(['fa', 'en'] as NumberLocale[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setNumberLocale(l)}
                    className={`min-h-[40px] rounded-xl text-xs font-bold border ${
                      numberLocale === l
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {l === 'fa' ? '۱۲۳ فارسی' : '123 EN'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-xs text-slate-500 block mb-1.5">تقویم</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(['jalali', 'gregorian'] as CalendarType[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCalendarType(c)}
                    className={`min-h-[40px] rounded-xl text-xs font-bold border ${
                      calendarType === c
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {c === 'jalali' ? 'شمسی' : 'میلادی'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div>
              <span className="text-xs text-slate-500 block mb-1.5">تم نمایش</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(['dark', 'light'] as ThemeMode[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTheme(t)}
                    className={`min-h-[40px] rounded-xl text-xs font-bold border ${
                      theme === t
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {t === 'dark' ? 'تیره (پیش‌فرض)' : 'روشن'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-xs text-slate-500 block mb-1.5">رنگ اکشن</span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setAccent('lime')}
                  className={`min-h-[40px] rounded-xl text-xs font-bold border ${
                    accent === 'lime'
                      ? 'border-lime-400 bg-lime-400/15 text-lime-500'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  نئون لایم
                </button>
                <button
                  type="button"
                  onClick={() => setAccent('orange')}
                  className={`min-h-[40px] rounded-xl text-xs font-bold border ${
                    accent === 'orange'
                      ? 'border-orange-500 bg-orange-500/15 text-orange-500'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  نارنجی آتشین
                </button>
              </div>
            </div>
          </div>

          {/* Timer & Haptic Settings */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 items-end">
            <label className="block">
              <span className="text-xs text-slate-500">تایمر پیش‌فرض (ثانیه)</span>
              <input
                type="number"
                step={15}
                min={15}
                value={defaultRest}
                onChange={(e) => setDefaultRest(Number(e.target.value) || 90)}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-sm font-mono-num"
              />
            </label>

            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 ${
                soundEnabled
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                  : 'border-slate-200 dark:border-slate-800 text-slate-500'
              }`}
            >
              <Volume2 className="w-4 h-4" />
              <span>صدای تایمر: {soundEnabled ? 'روشن' : 'خاموش'}</span>
            </button>

            <button
              type="button"
              onClick={() => setHapticEnabled((v) => !v)}
              className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 ${
                hapticEnabled
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                  : 'border-slate-200 dark:border-slate-800 text-slate-500'
              }`}
            >
              <Vibrate className="w-4 h-4" />
              <span>لرزش موبایل: {hapticEnabled ? 'روشن' : 'خاموش'}</span>
            </button>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[48px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-sm flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'در حال ذخیره...' : 'ذخیره تنظیمات'}</span>
          </button>
        </div>

        {/* Right Column: PWA & Backup */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-[var(--accent)]" />
              <h3 className="text-base font-extrabold">نصب نسخه اپلیکیشن (PWA)</h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              آیرون‌لاگ را روی صفحه اصلی آیفون یا اندروید نصب کنید تا با آیکون اختصاصی و پشتیبانی آفلاین اجرا شود.
            </p>
            <PWAInstallButton />
          </div>

          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] p-5 space-y-3">
            <h3 className="text-base font-extrabold">پشتیبان‌گیری و خروجی لوکال (SQLite)</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              همه داده‌ها به صورت امن در دیتابیس SQLite محلی ذخیره می‌شوند. می‌توانید نسخه پشتیبان بگیرید یا تاریخچه تمرین را به اکسل ببرید. (برای حفظ امنیت و سبکی فایل، کلیدهای API هوش مصنوعی و عکس‌های پیشرفت داخل خروجی JSON قرار نمی‌گیرند.)
            </p>

            <div className="space-y-2.5 pt-1">
              <a
                href="/api/backup/export?format=json"
                className="w-full min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold flex items-center justify-center gap-2 hover:border-[var(--accent)]"
              >
                <Download className="w-4 h-4 text-[var(--accent)]" />
                <span>دانلود فایل پشتیبان کامل (JSON)</span>
              </a>

              <a
                href="/api/backup/export?format=csv"
                className="w-full min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold flex items-center justify-center gap-2 hover:border-[var(--accent)]"
              >
                <FileSpreadsheet className="w-4 h-4 text-[var(--accent)]" />
                <span>خروجی تاریخچه تمرین (CSV / اکسل)</span>
              </a>

              <label className="w-full min-h-[44px] px-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer hover:border-[var(--accent)]">
                <Upload className="w-4 h-4 text-[var(--accent)]" />
                <span>بازیابی از فایل پشتیبان (Import JSON)</span>
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportJson}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={handleResetAll}
                className="w-full min-h-[44px] px-4 rounded-xl border border-rose-500/30 text-rose-500 text-xs font-bold flex items-center justify-center gap-2 hover:bg-rose-500/10"
              >
                <RotateCcw className="w-4 h-4" />
                <span>بازنشانی کامل داده‌ها (با تأیید)</span>
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
