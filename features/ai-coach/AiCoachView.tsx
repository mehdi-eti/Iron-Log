'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Brain,
  CheckCircle2,
  Edit3,
  KeyRound,
  Play,
  RefreshCw,
  Settings,
  Sparkles,
} from 'lucide-react';
import { AI_PROVIDER_META_MAP } from '@/lib/ai-providers-meta';
import type {
  AiCoachState,
  AiProfileInput,
  BootstrapPayload,
  TrainingDay,
  TrainingProgram,
} from '@/types/ironlog';
import type { AppTab } from '@/components/shared/AppShell';
import { useToast } from '@/components/shared/ToastProvider';
import { AiCoachQuestionnaire } from './AiCoachQuestionnaire';
import { AiCoachLoading } from './AiCoachLoading';
import { AiCoachPreview } from './AiCoachPreview';
import { AiCoachChatPanel } from './AiCoachChatPanel';
import { AiCoachApprovalModal } from './AiCoachApprovalModal';

interface AiCoachViewProps {
  data: BootstrapPayload;
  onRefreshData: (nextData: BootstrapPayload) => void;
  onNavigate: (tab: AppTab) => void;
  onStartDayWorkout: (day: TrainingDay) => void;
  onPreviewActiveChange: (isPreviewActive: boolean) => void;
}

export function AiCoachView({
  data,
  onRefreshData,
  onNavigate,
  onStartDayWorkout,
  onPreviewActiveChange,
}: AiCoachViewProps) {
  const { showToast, confirmAction } = useToast();
  const [coachState, setCoachState] = useState<AiCoachState | null>(null);
  const [loadingInit, setLoadingInit] = useState(true);
  const [mode, setMode] = useState<'questionnaire' | 'generating' | 'preview' | 'approved_done'>(
    'questionnaire'
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [approvalModalOpen, setApprovalModalOpen] = useState(false);
  const [approvedProgramId, setApprovedProgramId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/ai-coach')
      .then((res) => res.json())
      .then((json: AiCoachState & { error?: string }) => {
        if (!active) return;
        if (json.error) {
          setErrorMsg(json.error);
        } else {
          setCoachState(json);
          if (json.status === 'preview' && json.versions.length > 0) {
            setMode('preview');
          } else {
            setMode('questionnaire');
          }
        }
      })
      .catch(() => {
        if (active) setErrorMsg('خطا در بارگذاری اطلاعات مربی هوشمند.');
      })
      .finally(() => {
        if (active) setLoadingInit(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    onPreviewActiveChange(mode === 'preview');
    return () => onPreviewActiveChange(false);
  }, [mode, onPreviewActiveChange]);

  const handleSaveProfile = async (nextProfile: AiProfileInput) => {
    setSavingProfile(true);
    setCoachState((prev) => (prev ? { ...prev, aiProfile: nextProfile } : prev));
    try {
      await fetch('/api/ai-coach/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextProfile),
      });
    } catch {
      // Silent retry next step
    } finally {
      setSavingProfile(false);
    }
  };

  const handleGenerateProgram = async (profileToUse: AiProfileInput) => {
    setErrorMsg(null);
    setMode('generating');
    setBusyAction(true);
    try {
      const res = await fetch('/api/ai-coach/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile: profileToUse }),
      });
      const json = (await res.json()) as AiCoachState & { error?: string };
      if (!res.ok || json.error) {
        throw new Error(json.error || 'خطا در ساخت برنامه هوشمند.');
      }
      setCoachState(json);
      setMode('preview');
      showToast('پیش‌نمایش برنامه هوشمند آماده شد! پیش از ذخیره نهایی بررسی‌اش کن.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطا در ارتباط با مربی هوشمند';
      setErrorMsg(msg);
      setMode(coachState?.versions?.length ? 'preview' : 'questionnaire');
      showToast(msg, 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleSendFeedback = async (message: string) => {
    setErrorMsg(null);
    setBusyAction(true);
    try {
      const res = await fetch('/api/ai-coach/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      });
      const json = (await res.json()) as AiCoachState & { error?: string };
      if (!res.ok || json.error) {
        throw new Error(json.error || 'خطا در اصلاح برنامه.');
      }
      setCoachState(json);
      showToast(`نسخه ${json.currentVersion} برنامه با تغییرات جدید آماده شد.`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'خطا در ارسال بازخورد';
      showToast(msg, 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleSwitchVersion = async (targetVersion: number) => {
    setBusyAction(true);
    try {
      const res = await fetch('/api/ai-coach/undo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetVersion }),
      });
      const json = (await res.json()) as AiCoachState & { error?: string };
      if (!res.ok || json.error) {
        throw new Error(json.error || 'خطا در تغییر نسخه.');
      }
      setCoachState(json);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا', 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleUndoVersion = async () => {
    setBusyAction(true);
    try {
      const res = await fetch('/api/ai-coach/undo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const json = (await res.json()) as AiCoachState & { error?: string };
      if (!res.ok || json.error) {
        throw new Error(json.error || 'خطا در بازگردانی نسخه.');
      }
      setCoachState(json);
      showToast(`برنامه به نسخه ${json.currentVersion} بازگردانده شد.`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا', 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleApproveProgram = async (customName: string, activate: boolean) => {
    if (!coachState?.generatedProgramId) return;
    setBusyAction(true);
    try {
      const res = await fetch('/api/ai-coach/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          generatedProgramId: coachState.generatedProgramId,
          versionNumber: coachState.currentVersion,
          customName,
          activate,
        }),
      });
      const json = (await res.json()) as {
        bootstrap?: BootstrapPayload;
        coachState?: AiCoachState;
        createdProgramId?: number;
        error?: string;
      };
      if (!res.ok || json.error || !json.bootstrap || !json.coachState) {
        throw new Error(json.error || 'خطا در ذخیره نهایی برنامه.');
      }

      onRefreshData(json.bootstrap);
      setCoachState(json.coachState);
      setApprovedProgramId(json.createdProgramId ?? null);
      setApprovalModalOpen(false);
      setMobileChatOpen(false);
      setMode('approved_done');
      showToast('برنامه با موفقیت در آیرون‌لاگ ذخیره و آماده استفاده شد!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ذخیره برنامه', 'error');
    } finally {
      setBusyAction(false);
    }
  };

  const handleCancelDraft = async () => {
    const ok = await confirmAction({
      title: 'لغو پیش‌نویس برنامه AI',
      message: 'این پیش‌نویس حذف شود؟ برنامه تمرینی فعلی شما بدون تغییر باقی می‌ماند.',
      confirmLabel: 'بله، لغو شود',
      destructive: true,
    });
    if (!ok) return;

    setBusyAction(true);
    try {
      const res = await fetch('/api/ai-coach/request', { method: 'DELETE' });
      const json = (await res.json()) as AiCoachState;
      setCoachState(json);
      setMobileChatOpen(false);
      setMode('questionnaire');
      showToast('پیش‌نویس لغو شد.', 'info');
    } catch {
      showToast('خطا در لغو پیش‌نویس', 'error');
    } finally {
      setBusyAction(false);
    }
  };

  if (loadingInit) {
    return (
      <div className="w-full rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] p-8 text-center">
        <Brain className="w-8 h-8 text-[var(--accent)] mx-auto animate-pulse" />
        <p className="text-sm font-bold text-slate-600 dark:text-slate-300 mt-3">
          در حال آماده‌سازی مربی هوشمند آیرون‌لاگ...
        </p>
      </div>
    );
  }

  const savedProgram: TrainingProgram | undefined = approvedProgramId
    ? data.programs.find((p) => p.id === approvedProgramId)
    : data.programs.find((p) => p.is_active) ?? data.programs[0];

  const activeVersion =
    coachState?.versions.find((v) => v.version_number === coachState.currentVersion) ??
    coachState?.versions[coachState.versions.length - 1];

  const activeAiProvider = data.aiProviders?.find((p) => p.is_active) ?? null;
  const activeAiLabel = activeAiProvider
    ? `${AI_PROVIDER_META_MAP[activeAiProvider.provider]?.shortName ?? activeAiProvider.provider} · ${activeAiProvider.model}`
    : data.hasEnvGeminiKey
    ? 'Gemini (پیش‌فرض سیستم)'
    : 'کلید API تنظیم نشده';

  return (
    <div className="w-full space-y-6">
      {/* Top Intro Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[var(--accent)]">
            <Sparkles className="w-4 h-4" />
            <span>مربی هوشمند و برنامه‌ساز AI</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white mt-1">
            طراحی برنامه تمرینی کاملاً شخصی‌سازی‌شده
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            در کمتر از ۲ دقیقه شرایطت را بگو، برنامه علمی FITT-VP را ببین، تا رضایت کامل اصلاحش کن و بعد ذخیره کن.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className={`self-start sm:self-center min-h-[40px] px-3.5 rounded-2xl border text-xs font-bold flex items-center gap-2 shrink-0 transition-colors ${
            activeAiProvider || data.hasEnvGeminiKey
              ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] hover:border-[var(--accent)]'
              : 'border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400'
          }`}
        >
          <KeyRound className="w-3.5 h-3.5 text-[var(--accent)]" />
          <span>متصل به:</span>
          <span className="font-mono-num" dir="ltr">
            {activeAiLabel}
          </span>
          <Settings className="w-3.5 h-3.5 text-slate-400" />
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-rose-700 dark:text-rose-300">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="min-h-[36px] px-3 rounded-xl border border-rose-500/40 font-bold flex items-center gap-1.5 hover:bg-rose-500/10"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>مدیریت کلید API</span>
            </button>
            {coachState && (
              <button
                type="button"
                onClick={() => handleGenerateProgram(coachState.aiProfile)}
                className="min-h-[36px] px-3 rounded-xl bg-rose-500 text-white font-bold flex items-center gap-1"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>تلاش مجدد</span>
              </button>
            )}
          </div>
        </div>
      )}

      {mode === 'questionnaire' && coachState && (
        <AiCoachQuestionnaire
          initialProfile={coachState.aiProfile}
          userProfile={data.profile}
          locale={data.profile.number_locale}
          savingProfile={savingProfile}
          onSaveProfile={handleSaveProfile}
          onSubmitGenerate={handleGenerateProgram}
          hasExistingPreview={coachState.versions.length > 0}
          onCancelToPreview={() => setMode('preview')}
        />
      )}

      {mode === 'generating' && <AiCoachLoading />}

      {mode === 'preview' && coachState && activeVersion && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 min-w-0">
            <AiCoachPreview
              versions={coachState.versions}
              currentVersionNumber={coachState.currentVersion}
              locale={data.profile.number_locale}
              busy={busyAction}
              onSelectVersion={handleSwitchVersion}
              onUndoVersion={handleUndoVersion}
              onOpenChatMobile={() => setMobileChatOpen(true)}
              onOpenApprovalModal={() => setApprovalModalOpen(true)}
              onRegenerate={() => handleGenerateProgram(coachState.aiProfile)}
              onEditQuestions={() => setMode('questionnaire')}
              onCancelDraft={handleCancelDraft}
            />
          </div>

          <div className="hidden lg:block lg:col-span-4 lg:sticky lg:top-6">
            <AiCoachChatPanel
              messages={coachState.messages}
              currentVersion={coachState.currentVersion}
              locale={data.profile.number_locale}
              busy={busyAction}
              onSendFeedback={handleSendFeedback}
            />
          </div>
        </div>
      )}

      {mode === 'approved_done' && (
        <div className="w-full rounded-3xl border border-[var(--accent)]/40 bg-white dark:bg-[#131720] p-6 sm:p-8 text-center space-y-5">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[var(--accent-soft)] flex items-center justify-center">
            <CheckCircle2 className="w-9 h-9 text-[var(--accent)]" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              برنامه اختصاصی تو با موفقیت ذخیره شد!
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
              برنامه «{savedProgram?.name}» اکنون در بخش برنامه‌های آیرون‌لاگ قرار گرفته، کاملاً قابل ویرایش دستی است و می‌توانی همین الان تمرین را شروع کنی.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            {savedProgram?.days[0] && (
              <button
                type="button"
                onClick={() => onStartDayWorkout(savedProgram.days[0])}
                className="min-h-[48px] px-4 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-sm flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>شروع جلسه اول</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('programs')}
              className="min-h-[48px] px-4 rounded-2xl border border-slate-200 dark:border-slate-700 font-bold text-sm flex items-center justify-center gap-2 hover:border-[var(--accent)]"
            >
              <Edit3 className="w-4 h-4 text-[var(--accent)]" />
              <span>مشاهده و ویرایش دستی برنامه</span>
            </button>

            <button
              type="button"
              onClick={() => setMode('questionnaire')}
              className="min-h-[48px] px-4 rounded-2xl bg-slate-100 dark:bg-slate-800 font-bold text-sm flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-[var(--accent)]" />
              <span>ساخت برنامه جدید با AI</span>
            </button>
          </div>
        </div>
      )}

      {/* Mobile Chat Drawer */}
      {mobileChatOpen && coachState && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end justify-center"
          onClick={() => setMobileChatOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl h-[85vh] rounded-t-3xl overflow-hidden bg-white dark:bg-[#131720]"
          >
            <AiCoachChatPanel
              messages={coachState.messages}
              currentVersion={coachState.currentVersion}
              locale={data.profile.number_locale}
              busy={busyAction}
              onSendFeedback={handleSendFeedback}
              onCloseMobile={() => setMobileChatOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Final Approval Modal */}
      {approvalModalOpen && coachState && activeVersion && (
        <AiCoachApprovalModal
          program={activeVersion.program_data}
          versionNumber={coachState.currentVersion}
          locale={data.profile.number_locale}
          busy={busyAction}
          onConfirm={handleApproveProgram}
          onClose={() => setApprovalModalOpen(false)}
        />
      )}
    </div>
  );
}
