'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { Download, Share, PlusSquare, WifiOff, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const emptySubscribe = () => () => {};

function useClientFlags() {
  return useSyncExternalStore(
    emptySubscribe,
    () => {
      const isStandalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true;
      const ua = window.navigator.userAgent.toLowerCase();
      return `${isStandalone ? '1' : '0'}:${/iphone|ipad|ipod/.test(ua) ? '1' : '0'}`;
    },
    () => '0:0'
  );
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installedOverride, setInstalledOverride] = useState(false);
  const flags = useClientFlags();
  const [standaloneFlag, iosFlag] = flags.split(':');
  const isInstalled = installedOverride || standaloneFlag === '1';
  const isIOS = iosFlag === '1';

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onInstalled = () => {
      setInstalledOverride(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstalledOverride(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    install,
  };
}

export function useOnlineStatus() {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener('online', cb);
      window.addEventListener('offline', cb);
      return () => {
        window.removeEventListener('online', cb);
        window.removeEventListener('offline', cb);
      };
    },
    () => navigator.onLine,
    () => true
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 left-4 right-4 sm:right-auto sm:w-80 z-50 flex items-center gap-2.5 rounded-2xl bg-amber-600/95 text-white px-4 py-2.5 text-xs font-semibold shadow-xl backdrop-blur-md">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>حالت آفلاین — داده‌های ذخیره‌شده محلی در دسترس هستند.</span>
    </div>
  );
}

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    if (compact) return null;
    return (
      <span className="text-xs font-medium text-emerald-500">
        نصب‌شده به صورت اپلیکیشن (PWA)
      </span>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] px-4 py-2 text-sm font-bold shadow-sm hover:opacity-90 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
      >
        <Download className="w-4 h-4" />
        <span>نصب اپلیکیشن</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowIOSGuide(true)}
        className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 px-4 py-2 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
      >
        <Download className="w-4 h-4 text-[var(--accent)]" />
        <span>{isIOS ? 'نصب روی آیفون' : 'راهنمای نصب PWA'}</span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#141820] border border-slate-200 dark:border-slate-800 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                نصب آیرون‌لاگ روی صفحه اصلی
              </h3>
              <button
                type="button"
                aria-label="بستن"
                onClick={() => setShowIOSGuide(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              <div className="flex items-start gap-3">
                <Share className="w-5 h-5 text-[var(--accent)] shrink-0 mt-0.5" />
                <p>در مرورگر Safari آیفون دکمه اشتراک‌گذاری (Share) را در نوار پایین لمس کنید.</p>
              </div>
              <div className="flex items-start gap-3">
                <PlusSquare className="w-5 h-5 text-[var(--accent)] shrink-0 mt-0.5" />
                <p>گزینه <strong>Add to Home Screen</strong> را انتخاب و تایید کنید تا آیکون آیرون‌لاگ اضافه شود.</p>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                در کروم اندروید یا دسکتاپ نیز می‌توانید از منوی مرورگر گزینه Install App را بزنید.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-sm"
            >
              متوجه شدم
            </button>
          </div>
        </div>
      )}
    </>
  );
}
