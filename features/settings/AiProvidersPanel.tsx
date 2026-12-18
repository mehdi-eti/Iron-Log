'use client';

import React, { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Plus,
  Power,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { AI_PROVIDER_LIST, AI_PROVIDER_META_MAP } from '@/lib/ai-providers-meta';
import type {
  AiProviderConfigPublic,
  AiProviderType,
  BootstrapPayload,
} from '@/types/ironlog';
import { useToast } from '@/components/shared/ToastProvider';

interface AiProvidersPanelProps {
  providers: AiProviderConfigPublic[];
  hasEnvGeminiKey: boolean;
  onRefreshData: (nextData: BootstrapPayload) => void;
}

export function AiProvidersPanel({
  providers,
  hasEnvGeminiKey,
  onRefreshData,
}: AiProvidersPanelProps) {
  const { showToast, confirmAction } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AiProviderConfigPublic | null>(null);

  const [provider, setProvider] = useState<AiProviderType>('gemini');
  const [label, setLabel] = useState('');
  const [model, setModel] = useState(AI_PROVIDER_META_MAP.gemini.defaultModel);
  const [baseUrl, setBaseUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [activateOnSave, setActivateOnSave] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [testingId, setTestingId] = useState<number | null>(null);

  const activeProvider = providers.find((p) => p.is_active) ?? null;
  const currentMeta = AI_PROVIDER_META_MAP[provider];

  const openAddModal = () => {
    setEditingItem(null);
    setProvider('gemini');
    setLabel('');
    setModel(AI_PROVIDER_META_MAP.gemini.defaultModel);
    setBaseUrl('');
    setApiKey('');
    setShowKey(false);
    setActivateOnSave(true);
    setModalOpen(true);
  };

  const openEditModal = (item: AiProviderConfigPublic) => {
    setEditingItem(item);
    setProvider(item.provider);
    setLabel(item.label);
    setModel(item.model);
    setBaseUrl(item.base_url);
    setApiKey('');
    setShowKey(false);
    setActivateOnSave(item.is_active);
    setModalOpen(true);
  };

  const handleSelectProviderTab = (nextProvider: AiProviderType) => {
    const meta = AI_PROVIDER_META_MAP[nextProvider];
    setProvider(nextProvider);
    setModel(meta.defaultModel);
    if (nextProvider !== 'custom_openai') {
      setBaseUrl('');
    }
  };

  const handleSaveProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem && apiKey.trim().length < 8) {
      showToast('لطفاً یک کلید API معتبر وارد کنید.', 'error');
      return;
    }
    if (provider === 'custom_openai' && !baseUrl.trim()) {
      showToast('برای سرویس سفارشی، وارد کردن آدرس HTTPS الزامی است.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = editingItem ? `/api/ai-providers/${editingItem.id}` : '/api/ai-providers';
      const method = editingItem ? 'PUT' : 'POST';

      const payload: Record<string, unknown> = {
        label: label.trim() || currentMeta.name,
        provider,
        model: model.trim() || currentMeta.defaultModel,
        base_url: provider === 'custom_openai' ? baseUrl.trim() : '',
        is_active: activateOnSave,
      };
      if (apiKey.trim()) {
        payload.api_key = apiKey.trim();
      }

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        bootstrap?: BootstrapPayload;
        error?: string;
      };
      if (!res.ok || !json.bootstrap) {
        throw new Error(json.error || 'خطا در ذخیره کلید API');
      }

      onRefreshData(json.bootstrap);
      setModalOpen(false);
      showToast(
        editingItem
          ? 'تنظیمات کلید API با موفقیت ویرایش شد.'
          : activateOnSave
          ? 'کلید API اضافه و به عنوان سرویس فعال انتخاب شد.'
          : 'کلید API با موفقیت ذخیره شد.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ذخیره کلید API', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (item: AiProviderConfigPublic) => {
    const nextActive = !item.is_active;
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/ai-providers/${item.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'activate',
          is_active: nextActive,
        }),
      });
      const json = (await res.json()) as {
        bootstrap?: BootstrapPayload;
        error?: string;
      };
      if (!res.ok || !json.bootstrap) {
        throw new Error(json.error || 'خطا در تغییر وضعیت کلید');
      }
      onRefreshData(json.bootstrap);
      showToast(
        nextActive
          ? `سرویس «${item.label}» فعال شد و جایگزین سرویس قبلی گردید.`
          : `سرویس «${item.label}» غیرفعال شد.`,
        nextActive ? 'success' : 'info'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در تغییر وضعیت کلید', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleTestConnection = async (item: AiProviderConfigPublic) => {
    setTestingId(item.id);
    try {
      const res = await fetch(`/api/ai-providers/${item.id}/test`, {
        method: 'POST',
      });
      const json = (await res.json()) as {
        ok?: boolean;
        message?: string;
        bootstrap?: BootstrapPayload;
        error?: string;
      };
      if (json.bootstrap) {
        onRefreshData(json.bootstrap);
      }
      if (!res.ok && !json.message) {
        throw new Error(json.error || 'خطا در تست اتصال');
      }
      showToast(
        json.message || (json.ok ? 'اتصال موفق بود.' : 'تست اتصال ناموفق بود.'),
        json.ok ? 'success' : 'error'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در تست اتصال', 'error');
    } finally {
      setTestingId(null);
    }
  };

  const handleDelete = async (item: AiProviderConfigPublic) => {
    const ok = await confirmAction({
      title: 'حذف کلید API',
      message: `کلید «${item.label}» برای همیشه حذف شود؟`,
      confirmLabel: 'حذف کلید',
      destructive: true,
    });
    if (!ok) return;

    setBusyId(item.id);
    try {
      const res = await fetch(`/api/ai-providers/${item.id}`, {
        method: 'DELETE',
      });
      const json = (await res.json()) as {
        bootstrap?: BootstrapPayload;
        error?: string;
      };
      if (!res.ok || !json.bootstrap) {
        throw new Error(json.error || 'خطا در حذف کلید');
      }
      onRefreshData(json.bootstrap);
      showToast('کلید API حذف شد.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در حذف کلید', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131720] p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-2xl bg-[var(--accent-soft)] flex items-center justify-center">
              <KeyRound className="w-5 h-5 text-[var(--accent)]" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                اتصال سرویس‌های هوش مصنوعی (API Keys)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                چند کلید از Gemini، OpenAI، Claude، OpenRouter، DeepSeek یا Groq ذخیره کنید؛ همزمان فقط یک سرویس فعال است.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="min-h-[44px] px-4 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>افزودن کلید API</span>
        </button>
      </div>

      {/* Active connection status banner */}
      <div
        className={`rounded-2xl border p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
          activeProvider
            ? 'border-emerald-500/30 bg-emerald-500/10'
            : hasEnvGeminiKey
            ? 'border-sky-500/30 bg-sky-500/10'
            : 'border-amber-500/30 bg-amber-500/10'
        }`}
      >
        <div className="flex items-start sm:items-center gap-3">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              activeProvider
                ? 'bg-emerald-500/20 text-emerald-500'
                : hasEnvGeminiKey
                ? 'bg-sky-500/20 text-sky-500'
                : 'bg-amber-500/20 text-amber-500'
            }`}
          >
            <Power className="w-4 h-4" />
          </div>
          <div className="text-xs space-y-0.5">
            {activeProvider ? (
              <>
                <div className="font-extrabold text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                  <span>سرویس فعال مربی هوشمند:</span>
                  <span className="px-2 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                    {activeProvider.label}
                  </span>
                  <span className="font-mono-num text-[11px] text-slate-600 dark:text-slate-300" dir="ltr">
                    {activeProvider.model}
                  </span>
                </div>
                <p className="text-slate-600 dark:text-slate-300">
                  تمامی درخواست‌های ساخت و اصلاح برنامه تمرینی به این سرویس ارسال می‌شوند.
                </p>
              </>
            ) : hasEnvGeminiKey ? (
              <>
                <div className="font-extrabold text-slate-900 dark:text-white">
                  در حال استفاده از کلید پیش‌فرض سیستم (Google Gemini)
                </div>
                <p className="text-slate-600 dark:text-slate-300">
                  می‌توانید کلید شخصی Gemini، OpenAI، Claude یا سایر سرویس‌ها را اضافه و فعال کنید تا جایگزین شود.
                </p>
              </>
            ) : (
              <>
                <div className="font-extrabold text-slate-900 dark:text-white">
                  هیچ کلید API فعالی انتخاب نشده است
                </div>
                <p className="text-slate-600 dark:text-slate-300">
                  برای ساخت برنامه با مربی هوشمند، یک کلید API اضافه کرده و آن را فعال کنید.
                </p>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
          <ShieldCheck className="w-4 h-4 text-[var(--accent)]" />
          <span>ذخیره رمزنگاری‌شده در سرور</span>
        </div>
      </div>

      {/* Saved keys list */}
      {providers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center space-y-2">
          <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
            هنوز کلید API شخصی ذخیره نکرده‌اید
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            با افزودن کلید Gemini، OpenAI (ChatGPT)، Claude، OpenRouter، DeepSeek یا Groq می‌توانید مدل دلخواه خود را به مربی هوشمند متصل کنید.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {providers.map((item) => {
            const meta = AI_PROVIDER_META_MAP[item.provider] ?? AI_PROVIDER_META_MAP.custom_openai;
            const isBusy = busyId === item.id;
            const isTesting = testingId === item.id;

            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3.5 transition-colors ${
                  item.is_active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]/40 dark:bg-[var(--accent-soft)]/15'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-lg border ${meta.accentBadgeClass}`}
                        >
                          {meta.shortName}
                        </span>
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                          {item.label}
                        </h3>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-mono-num bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-2 py-0.5 rounded-md" dir="ltr">
                          {item.model}
                        </span>
                        <span className="font-mono-num" dir="ltr">
                          {item.masked_key}
                        </span>
                      </div>
                      {item.provider === 'custom_openai' && item.base_url && (
                        <div className="mt-1 text-[11px] text-slate-500 truncate font-mono-num" dir="ltr">
                          {item.base_url}
                        </div>
                      )}
                    </div>

                    <span
                      className={`shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-xl ${
                        item.is_active
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                          : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {item.is_active ? 'فعال' : 'غیرفعال'}
                    </span>
                  </div>

                  {/* Test status */}
                  {item.last_test_status !== 'untested' && (
                    <div
                      className={`text-[11px] rounded-xl px-2.5 py-1.5 flex items-start gap-1.5 ${
                        item.last_test_status === 'ok'
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {item.last_test_status === 'ok' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      )}
                      <span className="leading-relaxed">{item.last_test_message}</span>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleToggleActive(item)}
                    className={`flex-1 min-w-[110px] min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                      item.is_active
                        ? 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-800'
                        : 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    }`}
                  >
                    {isBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Power className="w-3.5 h-3.5" />
                    )}
                    <span>{item.is_active ? 'غیرفعال کردن' : 'فعال‌سازی'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isTesting}
                    onClick={() => handleTestConnection(item)}
                    className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 hover:border-[var(--accent)]"
                  >
                    {isTesting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent)]" />
                    ) : (
                      <Activity className="w-3.5 h-3.5 text-[var(--accent)]" />
                    )}
                    <span>تست اتصال</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    aria-label="ویرایش کلید"
                    className="min-h-[38px] w-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:border-[var(--accent)]"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDelete(item)}
                    aria-label="حذف کلید"
                    className="min-h-[38px] w-[38px] rounded-xl border border-rose-500/30 bg-rose-500/5 flex items-center justify-center text-rose-500 hover:bg-rose-500/15"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
          onClick={() => setModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden rounded-3xl border border-slate-200/90 dark:border-slate-700/70 bg-white dark:bg-[#11151E] shadow-[0_24px_60px_-12px_rgba(0,0,0,0.55)] ring-1 ring-black/5 dark:ring-white/5"
          >
            {/* Modal Header */}
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200/80 dark:border-slate-800/90 bg-slate-50/75 dark:bg-[#161B26]/90 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] shadow-md ring-4 ring-[var(--accent-soft)] flex items-center justify-center shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">
                    {editingItem ? 'ویرایش کلید API' : 'افزودن کلید API جدید'}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    سرویس هوش مصنوعی، نام مدل و کلید اتصال خود را مشخص کنید
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="بستن پنجره"
                className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveProvider}
              className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4"
            >
              {/* Provider selector */}
              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/35 p-3.5 sm:p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                    ۱. انتخاب سرویس هوش مصنوعی
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400">
                    {currentMeta.name}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {AI_PROVIDER_LIST.map((item) => {
                    const isSelected = provider === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectProviderTab(item.id)}
                        className={`min-h-[42px] px-3 rounded-xl border text-xs transition-all active:scale-[0.98] flex items-center justify-center gap-1.5 ${
                          item.id === 'custom_openai' ? 'col-span-2 sm:col-span-2' : ''
                        } ${
                          isSelected
                            ? 'border-transparent bg-[var(--accent)] text-[var(--accent-fg)] font-black shadow-sm'
                            : 'border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-950/70 text-slate-600 dark:text-slate-300 font-bold hover:border-slate-300 dark:hover:border-slate-700 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <span>{item.id === 'custom_openai' ? 'سرویس سفارشی (Custom)' : item.shortName}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-xl border border-slate-200/70 dark:border-slate-800/80 bg-white/80 dark:bg-slate-950/60 px-3 py-2 text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                  <span>{currentMeta.keyHint}</span>
                </div>
              </div>

              {/* Label & Model row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-stretch">
                <label className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/35 p-3.5 flex flex-col justify-between transition-colors focus-within:border-[var(--accent)] focus-within:bg-white dark:focus-within:bg-slate-900/70">
                  <div>
                    <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200 flex items-center justify-between gap-2">
                      <span>۲. عنوان دلخواه</span>
                      <span className="text-[10px] font-medium text-slate-400">اختیاری</span>
                    </span>
                    <input
                      type="text"
                      value={label}
                      onChange={(e) => setLabel(e.target.value)}
                      placeholder={currentMeta.name}
                      className="mt-2 w-full min-h-[42px] rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-950/80 px-3 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)] transition-all"
                    />
                  </div>
                  <span className="text-[11px] text-slate-400 mt-2 block">
                    برای تشخیص سریع بین چند کلید ذخیره‌شده
                  </span>
                </label>

                <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/35 p-3.5 space-y-2.5 transition-colors focus-within:border-[var(--accent)] focus-within:bg-white dark:focus-within:bg-slate-900/70">
                  <label className="block">
                    <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200 block">
                      ۳. نام مدل (Model)
                    </span>
                    <input
                      type="text"
                      dir="ltr"
                      value={model}
                      onChange={(e) => setModel(e.target.value)}
                      placeholder={currentMeta.defaultModel}
                      className="mt-2 w-full min-h-[42px] rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-950/80 px-3 text-xs sm:text-sm font-bold font-mono-num text-left text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)] transition-all"
                    />
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {currentMeta.presetModels.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        dir="ltr"
                        onClick={() => setModel(preset)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-mono-num border transition-colors ${
                          model === preset
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-slate-900 dark:text-white font-bold'
                            : 'border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-950/60 text-slate-500 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Base URL for custom provider */}
              {currentMeta.requiresBaseUrl && (
                <label className="block rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/35 p-3.5 transition-colors focus-within:border-[var(--accent)] focus-within:bg-white dark:focus-within:bg-slate-900/70">
                  <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200 flex items-center justify-between gap-2">
                    <span>آدرس سرویس (Base URL)</span>
                    <span className="text-[10px] font-semibold text-amber-500">الزاماً HTTPS</span>
                  </span>
                  <input
                    type="url"
                    dir="ltr"
                    required
                    value={baseUrl}
                    onChange={(e) => setBaseUrl(e.target.value)}
                    placeholder="https://api.example.com/v1"
                    className="mt-2 w-full min-h-[42px] rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-950/80 px-3 text-xs sm:text-sm font-mono-num text-left text-slate-900 dark:text-white focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)] transition-all"
                  />
                </label>
              )}

              {/* API Key input */}
              <label className="block rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/35 p-3.5 transition-colors focus-within:border-[var(--accent)] focus-within:bg-white dark:focus-within:bg-slate-900/70">
                <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200 flex items-center justify-between gap-2">
                  <span>
                    {editingItem
                      ? '۴. کلید API جدید'
                      : '۴. کلید API'}
                  </span>
                  {editingItem && (
                    <span className="text-[10px] font-medium text-slate-400">
                      برای حفظ کلید قبلی خالی بگذارید
                    </span>
                  )}
                </span>
                <div className="relative mt-2">
                  <input
                    type={showKey ? 'text' : 'password'}
                    dir="ltr"
                    autoComplete="off"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder={
                      editingItem ? editingItem.masked_key : currentMeta.keyPlaceholder
                    }
                    className="w-full min-h-[44px] rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-950/80 pl-11 pr-3 text-sm font-mono-num text-left text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent-soft)] transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((v) => !v)}
                    aria-label={showKey ? 'مخفی کردن کلید' : 'نمایش کلید'}
                    className="absolute left-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
                  >
                    {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>

              {/* Activate toggle */}
              <label
                className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 cursor-pointer transition-colors ${
                  activateOnSave
                    ? 'border-[var(--accent)]/50 bg-[var(--accent-soft)]/35 dark:bg-[var(--accent-soft)]/15'
                    : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50'
                }`}
              >
                <div className="space-y-0.5">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white block">
                    فعال‌سازی بلافاصله پس از ذخیره
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block leading-relaxed">
                    کلید قبلی به صورت خودکار غیرفعال می‌شود و مربی هوشمند به این سرویس متصل می‌گردد.
                  </span>
                </div>
                <div className="relative shrink-0">
                  <input
                    type="checkbox"
                    checked={activateOnSave}
                    onChange={(e) => setActivateOnSave(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 rounded-full bg-slate-300 dark:bg-slate-700 peer-checked:bg-[var(--accent)] transition-colors" />
                  <div className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform peer-checked:-translate-x-5" />
                </div>
              </label>

              {/* Footer Actions */}
              <div className="flex items-center gap-2.5 pt-3 border-t border-slate-200/80 dark:border-slate-800/80">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 min-h-[48px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-black text-sm flex items-center justify-center gap-2 shadow-lg hover:opacity-95 active:scale-[0.99] transition-all disabled:opacity-60"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingItem ? 'ذخیره تغییرات' : 'ذخیره کلید API'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[48px] px-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  انصراف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
