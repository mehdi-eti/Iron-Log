'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Home,
  CalendarRange,
  Dumbbell,
  TrendingUp,
  Settings,
  BookOpen,
  History,
  Timer,
  Sun,
  Moon,
  Sparkles,
  LayoutGrid,
  X,
} from 'lucide-react';
import type { AccentTheme, ThemeMode } from '@/types/ironlog';
import { OfflineIndicator } from './PwaSupport';

export type AppTab =
  | 'dashboard'
  | 'ai-coach'
  | 'programs'
  | 'workout'
  | 'progress'
  | 'settings'
  | 'exercises'
  | 'history';

interface AppShellProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  theme: ThemeMode;
  accent: AccentTheme;
  onToggleTheme: () => void;
  restRemainingSec: number | null;
  onOpenTools: () => void;
  hideMobileBottomNav?: boolean;
  children: React.ReactNode;
}

const PRIMARY_TABS: { id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'خانه', icon: Home },
  { id: 'workout', label: 'تمرین', icon: Dumbbell },
  { id: 'programs', label: 'برنامه', icon: CalendarRange },
  { id: 'ai-coach', label: 'مربی هوشمند AI', icon: Sparkles },
  { id: 'progress', label: 'پیشرفت', icon: TrendingUp },
];

const SECONDARY_TABS: { id: AppTab; label: string; desc: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'history', label: 'تاریخچه و تقویم', desc: 'مرور جلسات ثبت‌شده و تقویم', icon: History },
  { id: 'exercises', label: 'کتابخانه حرکات', desc: 'جستجو، فرم صحیح و حرکت شخصی', icon: BookOpen },
  { id: 'settings', label: 'تنظیمات و پشتیبان‌گیری', desc: 'واحد، تقویم، تم، API هوش مصنوعی و خروجی', icon: Settings },
];

const MOBILE_CORE_TABS: { id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'خانه', icon: Home },
  { id: 'programs', label: 'برنامه', icon: CalendarRange },
  { id: 'workout', label: 'تمرین', icon: Dumbbell },
  { id: 'progress', label: 'پیشرفت', icon: TrendingUp },
];

const MOBILE_MORE_ITEMS: { id: AppTab; label: string; desc: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'ai-coach', label: 'مربی هوشمند AI', desc: 'طراحی و اصلاح برنامه تمرینی', icon: Sparkles },
  ...SECONDARY_TABS,
];

export function AppShell({
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  restRemainingSec,
  onOpenTools,
  hideMobileBottomNav = false,
  children,
}: AppShellProps) {
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  const isMoreActive =
    activeTab === 'ai-coach' ||
    activeTab === 'history' ||
    activeTab === 'exercises' ||
    activeTab === 'settings';

  const handleSelectFromMore = (tab: AppTab) => {
    setMobileMoreOpen(false);
    onSelectTab(tab);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F6F7F9] dark:bg-[#0A0C0F] text-slate-900 dark:text-slate-100">
      {/* Desktop RTL Right Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-l border-slate-200 dark:border-slate-800/80 bg-white/90 dark:bg-[#101319]/95 backdrop-blur-md p-5 justify-between">
        <div>
          <div className="flex items-center justify-between mb-8">
            <button
              type="button"
              onClick={() => onSelectTab('dashboard')}
              className="text-xl font-black tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
            >
              آیرون‌لاگ
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="تغییر تم روشن و تاریک"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          <nav className="space-y-1.5" aria-label="منوی اصلی">
            {PRIMARY_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="my-5 border-t border-slate-200 dark:border-slate-800/80" />

          <nav className="space-y-1.5" aria-label="ابزارهای تکمیلی">
            {SECONDARY_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-slate-900 text-white dark:bg-slate-800 dark:text-[var(--accent)]'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80 space-y-2">
          <button
            type="button"
            onClick={onOpenTools}
            className="w-full min-h-[44px] flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 hover:border-[var(--accent)] transition-colors text-xs font-semibold"
          >
            <span className="flex items-center gap-2">
              <Timer className="w-4 h-4 text-[var(--accent)]" />
              <span>ابزار و محاسبه‌گر 1RM</span>
            </span>
            {restRemainingSec !== null && restRemainingSec > 0 && (
              <span className="font-mono-num font-bold text-[var(--accent)]">
                {Math.floor(restRemainingSec / 60)}:{String(restRemainingSec % 60).padStart(2, '0')}
              </span>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Compact Top Header */}
        <header className="lg:hidden sticky top-0 z-30 h-13 px-4 flex items-center justify-between bg-white/85 dark:bg-[#0A0C0F]/85 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/80">
          <button
            type="button"
            onClick={() => {
              setMobileMoreOpen(false);
              onSelectTab('dashboard');
            }}
            className="text-lg font-black tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            آیرون‌لاگ
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenTools}
              aria-label="تایمر و ماشین‌حساب پلیت"
              className="min-h-[40px] px-3 flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/80 text-xs font-bold whitespace-nowrap"
            >
              <Timer className="w-4 h-4 text-[var(--accent)]" />
              {restRemainingSec !== null && restRemainingSec > 0 ? (
                <span className="font-mono-num text-[var(--accent)]">
                  {Math.floor(restRemainingSec / 60)}:{String(restRemainingSec % 60).padStart(2, '0')}
                </span>
              ) : (
                <span>ابزار</span>
              )}
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="تغییر تم"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 pt-5 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile More Bottom Sheet (AI Coach, History, Exercises, Settings, Tools) */}
      <AnimatePresence>
        {mobileMoreOpen && !hideMobileBottomNav && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="lg:hidden fixed inset-0 z-30 bg-black/60 backdrop-blur-xs flex items-end pb-16"
            onClick={() => setMobileMoreOpen(false)}
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-3xl bg-white dark:bg-[#131720] border-t border-slate-200 dark:border-slate-800 p-4 pb-5 shadow-2xl space-y-3"
            >
              <div className="flex items-center justify-between px-1">
                <span className="text-sm font-black text-slate-900 dark:text-white">
                  بخش‌های بیشتر و ابزارها
                </span>
                <button
                  type="button"
                  aria-label="بستن منو"
                  onClick={() => setMobileMoreOpen(false)}
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {MOBILE_MORE_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectFromMore(item.id)}
                      className={`w-full min-h-[54px] px-3.5 py-2.5 rounded-2xl border text-right flex items-center gap-3 transition-colors ${
                        isActive
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          isActive
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                            : 'bg-white dark:bg-slate-800 text-[var(--accent)]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                          {item.label}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {item.desc}
                        </div>
                      </div>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => {
                    setMobileMoreOpen(false);
                    onOpenTools();
                  }}
                  className="w-full min-h-[50px] px-3.5 py-2.5 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-right flex items-center gap-3"
                >
                  <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                    <Timer className="w-4 h-4 text-[var(--accent)]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                      محاسبه‌گر 1RM، پلیت و تایمر
                    </div>
                  </div>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Fixed Bottom Navigation (4 core tabs + More drawer trigger, >= 48px touch targets) */}
      {!hideMobileBottomNav && (
        <nav
          aria-label="ناوبری موبایل"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/92 dark:bg-[#0E1117]/92 backdrop-blur-lg border-t border-slate-200 dark:border-slate-800/90 pb-safe"
        >
          <div className="grid grid-cols-5 items-center h-16 px-1">
            {MOBILE_CORE_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id && !mobileMoreOpen;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setMobileMoreOpen(false);
                    onSelectTab(tab.id);
                  }}
                  className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
                    isActive
                      ? 'text-[var(--accent)]'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-[1.9]'}`} />
                  <span className={`text-[11px] whitespace-nowrap ${isActive ? 'font-bold' : 'font-medium'}`}>
                    {tab.label}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setMobileMoreOpen((v) => !v)}
              aria-expanded={mobileMoreOpen}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
                mobileMoreOpen || isMoreActive
                  ? 'text-[var(--accent)]'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <LayoutGrid className={`w-5 h-5 ${mobileMoreOpen || isMoreActive ? 'stroke-[2.5]' : 'stroke-[1.9]'}`} />
              <span className={`text-[11px] whitespace-nowrap ${mobileMoreOpen || isMoreActive ? 'font-bold' : 'font-medium'}`}>
                بیشتر
              </span>
            </button>
          </div>
        </nav>
      )}

      <OfflineIndicator />
    </div>
  );
}
