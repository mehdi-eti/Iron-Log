import type { CalendarType, NumberLocale } from '@/types/ironlog';

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export const PERSIAN_MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

export const PERSIAN_WEEKDAYS = [
  'یکشنبه',
  'دوشنبه',
  'سه‌شنبه',
  'چهارشنبه',
  'پنج‌شنبه',
  'جمعه',
  'شنبه',
];

export const PERSIAN_WEEKDAYS_SHORT = ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'];

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

export function toEnglishDigits(input: string): string {
  let out = input;
  for (let i = 0; i < 10; i++) {
    out = out.replaceAll(PERSIAN_DIGITS[i], String(i)).replaceAll(ARABIC_DIGITS[i], String(i));
  }
  return out;
}

export function formatDigits(input: string | number, locale: NumberLocale): string {
  return locale === 'fa' ? toPersianDigits(input) : String(input);
}

export function formatNumber(
  value: number,
  locale: NumberLocale,
  maxFractionDigits = 1
): string {
  const rounded = Number.isInteger(value)
    ? String(value)
    : Number(value.toFixed(maxFractionDigits)).toString();
  const parts = rounded.split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '،');
  const joined = parts.length > 1 ? `${parts[0]}.${parts[1]}` : parts[0];
  if (locale === 'en') {
    return joined.replaceAll('،', ',');
  }
  return toPersianDigits(joined);
}

/**
 * Accurate Gregorian -> Jalali (Solar Hijri) algorithmic conversion.
 */
export function gregorianToJalali(gy: number, gm: number, gd: number): { jy: number; jm: number; jd: number } {
  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    355666 +
    365 * gy +
    Math.floor((gy2 + 3) / 4) -
    Math.floor((gy2 + 99) / 100) +
    Math.floor((gy2 + 399) / 400) +
    gd +
    g_d_m[gm - 1];
  let jy = -1595 + 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  const jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  return { jy, jm, jd };
}

/**
 * Accurate Jalali -> Gregorian conversion.
 */
export function jalaliToGregorian(jy: number, jm: number, jd: number): { gy: number; gm: number; gd: number } {
  const jy2 = jy + 1595;
  let days =
    -355668 +
    365 * jy2 +
    Math.floor(jy2 / 33) * 8 +
    Math.floor(((jy2 % 33) + 3) / 4) +
    jd +
    (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
  let gy = 400 * Math.floor(days / 146097);
  days %= 146097;
  if (days > 36524) {
    gy += 100 * Math.floor(--days / 36524);
    days %= 36524;
    if (days >= 365) days++;
  }
  gy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    gy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  let gd = days + 1;
  const sal_a = [0, 31, (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 0;
  for (gm = 0; gm < 13 && gd > sal_a[gm]; gm++) {
    gd -= sal_a[gm];
  }
  return { gy, gm, gd };
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isoToJalaliParts(isoDate: string): { jy: number; jm: number; jd: number } {
  const [y, m, d] = isoDate.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) {
    const today = getTodayISO().split('-').map(Number);
    return gregorianToJalali(today[0], today[1], today[2]);
  }
  return gregorianToJalali(y, m, d);
}

export function jalaliStringToISO(jalaliStr: string): string | null {
  const normalized = toEnglishDigits(jalaliStr).trim();
  const match = normalized.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  if (!match) return null;
  const jy = Number(match[1]);
  const jm = Number(match[2]);
  const jd = Number(match[3]);
  if (jy < 1300 || jy > 1500 || jm < 1 || jm > 12 || jd < 1 || jd > 31) return null;
  const { gy, gm, gd } = jalaliToGregorian(jy, jm, jd);
  return `${gy}-${String(gm).padStart(2, '0')}-${String(gd).padStart(2, '0')}`;
}

export function formatDate(
  isoDate: string,
  calendar: CalendarType,
  locale: NumberLocale,
  style: 'numeric' | 'long' | 'short' = 'numeric'
): string {
  const clean = isoDate.slice(0, 10);
  const [gy, gm, gd] = clean.split('-').map(Number);
  if (!gy || !gm || !gd) return clean;

  if (calendar === 'gregorian') {
    if (style === 'long') {
      const dt = new Date(gy, gm - 1, gd);
      const weekday = PERSIAN_WEEKDAYS[dt.getDay()];
      return formatDigits(`${weekday} ${gy}/${String(gm).padStart(2, '0')}/${String(gd).padStart(2, '0')}`, locale);
    }
    const raw = `${gy}/${String(gm).padStart(2, '0')}/${String(gd).padStart(2, '0')}`;
    return formatDigits(raw, locale);
  }

  const { jy, jm, jd } = gregorianToJalali(gy, gm, gd);
  if (style === 'long') {
    const dt = new Date(gy, gm - 1, gd);
    const weekday = PERSIAN_WEEKDAYS[dt.getDay()];
    return formatDigits(`${weekday} ${jd} ${PERSIAN_MONTHS[jm - 1]} ${jy}`, locale);
  }
  if (style === 'short') {
    return formatDigits(`${jd} ${PERSIAN_MONTHS[jm - 1]}`, locale);
  }
  const raw = `${jy}/${String(jm).padStart(2, '0')}/${String(jd).padStart(2, '0')}`;
  return formatDigits(raw, locale);
}

export function getWeekdayName(isoDate: string): string {
  const [y, m, d] = isoDate.slice(0, 10).split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return PERSIAN_WEEKDAYS[dt.getDay()] ?? '';
}

export function addDaysISO(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.slice(0, 10).split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

export const GREGORIAN_MONTHS_FA = [
  'ژانویه',
  'فوریه',
  'مارس',
  'آوریل',
  'مه',
  'ژوئن',
  'ژوئیه',
  'اوت',
  'سپتامبر',
  'اکتبر',
  'نوامبر',
  'دسامبر',
];

export const GREGORIAN_MONTHS_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function isJalaliLeapYear(jy: number): boolean {
  const g = jalaliToGregorian(jy, 12, 30);
  const back = gregorianToJalali(g.gy, g.gm, g.gd);
  return back.jy === jy && back.jm === 12 && back.jd === 30;
}

export function getJalaliMonthLength(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isJalaliLeapYear(jy) ? 30 : 29;
}

export function getGregorianMonthLength(gy: number, gm: number): number {
  return new Date(gy, gm, 0).getDate();
}

export function isoToCalendarParts(
  isoDate: string,
  calendar: CalendarType
): { year: number; month: number; day: number } {
  const clean = (isoDate || getTodayISO()).slice(0, 10);
  const [gy, gm, gd] = clean.split('-').map(Number);
  const validG = gy && gm && gd ? { gy, gm, gd } : (() => {
    const [ty, tm, td] = getTodayISO().split('-').map(Number);
    return { gy: ty, gm: tm, gd: td };
  })();
  if (calendar === 'gregorian') {
    return { year: validG.gy, month: validG.gm, day: validG.gd };
  }
  const j = gregorianToJalali(validG.gy, validG.gm, validG.gd);
  return { year: j.jy, month: j.jm, day: j.jd };
}

export function getStartOfIranWeekISO(isoDate: string): string {
  const [y, m, d] = isoDate.slice(0, 10).split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  // Saturday is day 6 in JS Date.getDay(); map Sat -> 0, Sun -> 1, ..., Fri -> 6
  const iranDayIndex = (dt.getDay() + 1) % 7;
  return addDaysISO(isoDate, -iranDayIndex);
}
