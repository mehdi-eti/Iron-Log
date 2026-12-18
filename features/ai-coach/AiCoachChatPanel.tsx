'use client';

import React, { useState } from 'react';
import { Send, MessageSquare, Sparkles, ShieldAlert, Loader2, X } from 'lucide-react';
import type { AiFeedbackMessage, NumberLocale } from '@/types/ironlog';
import { formatNumber } from '@/lib/jalali';

interface AiCoachChatPanelProps {
  messages: AiFeedbackMessage[];
  currentVersion: number;
  locale: NumberLocale;
  busy: boolean;
  onSendFeedback: (message: string) => void;
  onCloseMobile?: () => void;
}

const QUICK_SUGGESTIONS = [
  'کمرم درد می‌کند، ددلیفت را حذف کن',
  'این برنامه برای ۴۵ دقیقه سنگین است، زمانش را کمتر کن',
  'تمرکز روی بازو و سرشانه را بیشتر کن',
  'پرس سینه هالتر را با دمبل جایگزین کن',
  'یک روز استراحت بیشتر در هفته بگذار',
  'حرکات پا را کمی سبک‌تر و امن‌تر کن',
];

export function AiCoachChatPanel({
  messages,
  currentVersion,
  locale,
  busy,
  onSendFeedback,
  onCloseMobile,
}: AiCoachChatPanelProps) {
  const [input, setInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || busy) return;
    setInput('');
    onSendFeedback(trimmed);
  };

  return (
    <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] flex flex-col h-full max-h-[680px] overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] flex items-center justify-center">
            <MessageSquare className="w-4 h-4 text-[var(--accent)]" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              گفتگو و اصلاح برنامه با AI
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              نسخه فعال: {formatNumber(currentVersion, locale)} · تغییرات بدون ذخیره نهایی اعمال می‌شوند
            </p>
          </div>
        </div>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="بستن پنل گفتگو"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((m) => {
          const isUser = m.role === 'user';
          return (
            <div
              key={m.id}
              className={`flex flex-col ${isUser ? 'items-start' : 'items-end'}`}
            >
              <div
                className={`max-w-[92%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                  isUser
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-bold'
                    : 'bg-slate-100 dark:bg-slate-900/90 text-slate-800 dark:text-slate-200 border border-slate-200/70 dark:border-slate-800'
                }`}
              >
                <p className="whitespace-pre-line">{m.message_text}</p>
                {!isUser && m.change_summary && (
                  <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400 flex items-start gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[var(--accent)] shrink-0 mt-0.5" />
                    <span>
                      {m.resulting_version_number
                        ? `نسخه ${formatNumber(m.resulting_version_number, locale)}: `
                        : ''}
                      {m.change_summary}
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {busy && (
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 px-2 py-2">
            <Loader2 className="w-4 h-4 animate-spin text-[var(--accent)]" />
            <span>مربی در حال بررسی و اعمال تغییرات روی برنامه است…</span>
          </div>
        )}
      </div>

      {/* Quick Suggestions */}
      <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800/80">
        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
          پیشنهادهای سریع اصلاح:
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {QUICK_SUGGESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={busy}
              onClick={() => onSendFeedback(q)}
              className="min-h-[34px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-[var(--accent)] whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleSubmit}
        className="p-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={busy}
          placeholder="هر تغییری می‌خواهی بنویس (مثلاً: حرکت جلو بازو بیشتر بده)..."
          className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3.5 text-xs sm:text-sm"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          aria-label="ارسال درخواست تغییر"
          className="min-h-[44px] min-w-[44px] px-4 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-xs flex items-center justify-center gap-1.5 disabled:opacity-40 whitespace-nowrap"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">اعمال تغییر</span>
        </button>
      </form>

      <div className="px-4 pb-3 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
        <ShieldAlert className="w-3.5 h-3.5 shrink-0 text-amber-500" />
        <span>در صورت درد شدید یا محدودیت پزشکی جدید، حتماً به مربی اعلام کن.</span>
      </div>
    </div>
  );
}
