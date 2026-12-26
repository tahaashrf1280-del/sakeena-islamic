import React, {useEffect, useState} from 'react';
import {Download, PlusSquare, Share, X} from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'; platform: string}>;
}

export const PWAInstallButton: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as {standalone?: boolean}).standalone ===
        true;
    setIsInstalled(standalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowIOSGuide(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (isInstalled) return null;

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const {outcome} = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
    }
  };

  if (deferredPrompt) {
    return (
      <button
        type="button"
        onClick={handleInstallClick}
        aria-label="تثبيت تطبيق سكينة"
        title="تثبيت التطبيق على الشاشة الرئيسية"
        className="flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#C5A059]/45 bg-[#0B3B2E] px-3 text-xs font-medium text-[#F3E6C9] transition-colors hover:bg-[#0F513E] dark:border-[#D9BB7C]/40 dark:bg-[#C5A059] dark:text-[#071310] dark:hover:bg-[#D9BB7C]"
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span className="hidden sm:inline">تثبيت التطبيق</span>
        <span className="sm:hidden">تثبيت</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="إضافة سكينة إلى الشاشة الرئيسية"
          title="إضافة إلى الشاشة الرئيسية"
          className="flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#0F513E]/15 bg-white px-3 text-xs font-medium text-[#0B3B2E] transition-colors hover:border-[#C5A059]/55 dark:border-[#C5A059]/25 dark:bg-[#0E211C] dark:text-[#D9BB7C]"
        >
          <Download className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">تثبيت على iOS</span>
          <span className="sm:hidden">تثبيت</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="تثبيت تطبيق سكينة على iPhone"
            onClick={() => setShowIOSGuide(false)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl dark:bg-[#0E211C]"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-[#0B3B2E] dark:text-[#F3E6C9]">
                  تثبيت «سكينة» على الآيفون
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="إغلاق"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[#476058] hover:bg-[#F4F6F4] dark:text-[#9BB2A8] dark:hover:bg-[#142F28]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <ol className="mt-4 space-y-3 text-sm leading-relaxed text-[#385048] dark:text-[#C5D4CD]">
                <li className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0B3B2E]/8 text-[#0B3B2E] dark:bg-[#C5A059]/15 dark:text-[#D9BB7C]">
                    <Share className="h-4 w-4" />
                  </span>
                  <span>
                    اضغط على زر <strong>المشاركة</strong> في شريط متصفح Safari.
                  </span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0B3B2E]/8 text-[#0B3B2E] dark:bg-[#C5A059]/15 dark:text-[#D9BB7C]">
                    <PlusSquare className="h-4 w-4" />
                  </span>
                  <span>
                    اختر <strong>إضافة إلى الصفحة الرئيسية</strong> ثم{' '}
                    <strong>إضافة</strong>.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 min-h-[42px] w-full rounded-xl bg-[#0B3B2E] text-sm font-medium text-white hover:bg-[#0F513E] dark:bg-[#C5A059] dark:text-[#071310]"
              >
                حسناً
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
