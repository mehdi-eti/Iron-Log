'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { CalendarType, NumberLocale } from '@/types/ironlog';
import {
  GREGORIAN_MONTHS_EN,
  GREGORIAN_MONTHS_FA,
  PERSIAN_MONTHS,
  PERSIAN_WEEKDAYS_SHORT,
  formatDate,
  formatNumber,
  getGregorianMonthLength,
  getJalaliMonthLength,
  getTodayISO,
  isoToCalendarParts,
  jalaliToGregorian,
} from '@/lib/jalali';

interface DatePickerFieldProps {
  value: string; // YYYY-MM-DD or ''
  onChange: (isoDate: string) => void;
  calendarType: CalendarType;
  locale: NumberLocale;
  placeholder?: string;
  allowClear?: boolean;
  className?: string;
}

export function DatePickerField({
  value,
  onChange,
  calendarType,
  locale,
  placeholder = 'انتخاب تاریخ...',
  allowClear = false,
  className = '',
}: DatePickerFieldProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const baseParts = useMemo(
    () => isoToCalendarParts(value || getTodayISO(), calendarType),
    [value, calendarType]
  );

  const [viewYear, setViewYear] = useState(baseParts.year);
  const [viewMonth, setViewMonth] = useState(baseParts.month);

  const handleToggleOpen = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        const p = isoToCalendarParts(value || getTodayISO(), calendarType);
        setViewYear(p.year);
        setViewMonth(p.month);
      }
      return next;
    });
  };

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const cells = useMemo(() => {
    const result: { dayNum: number | null; iso: string | null }[] = [];
    if (calendarType === 'jalali') {
      const daysInMonth = getJalaliMonthLength(viewYear, viewMonth);
      const firstG = jalaliToGregorian(viewYear, viewMonth, 1);
      const firstDt = new Date(firstG.gy, firstG.gm - 1, firstG.gd);
      // Sat=0 .. Fri=6
      const offset = (firstDt.getDay() + 1) % 7;
      for (let i = 0; i < offset; i++) result.push({ dayNum: null, iso: null });
      for (let d = 1; d <= daysInMonth; d++) {
        const g = jalaliToGregorian(viewYear, viewMonth, d);
        const iso = `${g.gy}-${String(g.gm).padStart(2, '0')}-${String(g.gd).padStart(2, '0')}`;
        result.push({ dayNum: d, iso });
      }
    } else {
      const daysInMonth = getGregorianMonthLength(viewYear, viewMonth);
      const firstDt = new Date(viewYear, viewMonth - 1, 1);
      const offset = firstDt.getDay();
      for (let i = 0; i < offset; i++) result.push({ dayNum: null, iso: null });
      for (let d = 1; d <= daysInMonth; d++) {
        const iso = `${viewYear}-${String(viewMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        result.push({ dayNum: d, iso });
      }
    }
    return result;
  }, [calendarType, viewYear, viewMonth]);

  const prevMonth = () => {
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const monthTitle =
    calendarType === 'jalali'
      ? PERSIAN_MONTHS[viewMonth - 1]
      : locale === 'en'
        ? GREGORIAN_MONTHS_EN[viewMonth - 1]
        : GREGORIAN_MONTHS_FA[viewMonth - 1];

  const weekdayHeaders =
    calendarType === 'jalali'
      ? [
          PERSIAN_WEEKDAYS_SHORT[6],
          PERSIAN_WEEKDAYS_SHORT[0],
          PERSIAN_WEEKDAYS_SHORT[1],
          PERSIAN_WEEKDAYS_SHORT[2],
          PERSIAN_WEEKDAYS_SHORT[3],
          PERSIAN_WEEKDAYS_SHORT[4],
          PERSIAN_WEEKDAYS_SHORT[5],
        ]
      : locale === 'en'
        ? ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']
        : [
            PERSIAN_WEEKDAYS_SHORT[0],
            PERSIAN_WEEKDAYS_SHORT[1],
            PERSIAN_WEEKDAYS_SHORT[2],
            PERSIAN_WEEKDAYS_SHORT[3],
            PERSIAN_WEEKDAYS_SHORT[4],
            PERSIAN_WEEKDAYS_SHORT[5],
            PERSIAN_WEEKDAYS_SHORT[6],
          ];

  const todayISO = getTodayISO();

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={handleToggleOpen}
          className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 text-xs font-mono-num flex items-center justify-between gap-2 text-right hover:border-[var(--accent)] transition-colors"
        >
          <span className={value ? 'text-slate-900 dark:text-white font-bold' : 'text-slate-400'}>
            {value ? formatDate(value, calendarType, locale) : placeholder}
          </span>
          <Calendar className="w-4 h-4 text-[var(--accent)] shrink-0" />
        </button>
        {allowClear && value && (
          <button
            type="button"
            aria-label="پاک کردن تاریخ"
            onClick={() => {
              onChange('');
              setOpen(false);
            }}
            className="min-h-[42px] min-w-[38px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-center text-slate-400 hover:text-rose-500"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131720] p-3.5 shadow-2xl space-y-3">
          <div className="flex items-center justify-between">
            <button
              type="button"
              aria-label="ماه قبل"
              onClick={prevMonth}
              className="min-h-[34px] min-w-[34px] rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-center hover:border-[var(--accent)]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <span className="text-xs font-black text-slate-900 dark:text-white">
              {monthTitle}{' '}
              {formatNumber(viewYear, locale, 0).replace(/،|,/g, '')}
            </span>
            <button
              type="button"
              aria-label="ماه بعد"
              onClick={nextMonth}
              className="min-h-[34px] min-w-[34px] rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-center hover:border-[var(--accent)]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400">
            {weekdayHeaders.map((w, i) => (
              <div key={i} className="py-0.5">
                {w}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((cell, idx) => {
              if (!cell.dayNum || !cell.iso) return <div key={idx} className="h-8" />;
              const isSelected = value === cell.iso;
              const isToday = todayISO === cell.iso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => {
                    onChange(cell.iso!);
                    setOpen(false);
                  }}
                  className={`h-8 rounded-lg text-[11px] font-mono-num font-bold flex items-center justify-center transition-colors ${
                    isSelected
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : isToday
                        ? 'border border-[var(--accent)] text-[var(--accent)]'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {formatNumber(cell.dayNum, locale, 0)}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                onChange(todayISO);
                setOpen(false);
              }}
              className="text-[11px] font-bold text-[var(--accent)] hover:underline"
            >
              انتخاب امروز ({formatDate(todayISO, calendarType, locale, 'short')})
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[11px] font-semibold text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              بستن
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
