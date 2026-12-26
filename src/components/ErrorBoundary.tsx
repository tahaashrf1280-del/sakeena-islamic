import React from 'react';
import {AlertTriangle, RotateCcw, Trash2} from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  {children: React.ReactNode},
  ErrorBoundaryState
> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const message =
      error instanceof Error
        ? error.message
        : 'حدث خطأ غير متوقع أثناء تشغيل التطبيق.';
    return {
      hasError: true,
      errorMessage: message,
    };
  }

  componentDidCatch(error: unknown) {
    console.error('[Sakinah ErrorBoundary]', error);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetCache = async () => {
    try {
      const keysToDelete: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('sakinah_')) {
          keysToDelete.push(key);
        }
      }
      keysToDelete.forEach((key) => localStorage.removeItem(key));
    } catch {
      // Ignore storage errors
    }

    try {
      if ('caches' in window) {
        const cacheKeys = await caches.keys();
        await Promise.all(cacheKeys.map((k) => caches.delete(k)));
      }
    } catch {
      // Ignore cache API errors
    }

    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
    } catch {
      // Ignore SW errors
    }

    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        dir="rtl"
        className="flex min-h-screen flex-col items-center justify-center bg-[#FBF7EE] px-4 py-10 text-[#11241E] dark:bg-[#071310] dark:text-[#EAF0EC]"
      >
        <div className="w-full max-w-md space-y-5 rounded-3xl border border-[#C5A059]/35 bg-white p-7 text-center shadow-lg dark:border-[#C5A059]/25 dark:bg-[#0E211C]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/12 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
            <AlertTriangle className="h-7 w-7" />
          </div>

          <div className="space-y-2">
            <h1 className="font-quran text-2xl font-bold text-[#0B3B2E] dark:text-[#F3E6C9]">
              عذراً، حدث خطأ غير متوقع
            </h1>
            <p className="text-sm leading-relaxed text-[#476058] dark:text-[#A4B8AF]">
              تعذر عرض الصفحة بشكل صحيح حالياً. يمكنك إعادة تحميل التطبيق أو مسح
              البيانات المؤقتة لإعادة الفتح بسلاسة.
            </p>
          </div>

          {this.state.errorMessage && (
            <details className="rounded-xl border border-[#0F513E]/10 bg-[#F4F6F4] p-3 text-right text-xs text-[#476058] dark:border-[#C5A059]/15 dark:bg-[#071310] dark:text-[#9BB2A8]">
              <summary className="cursor-pointer font-medium text-[#0B3B2E] dark:text-[#D9BB7C]">
                تفاصيل الخطأ
              </summary>
              <p className="mt-2 break-words font-mono text-[11px]" dir="ltr">
                {this.state.errorMessage}
              </p>
            </details>
          )}

          <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
            <button
              type="button"
              onClick={this.handleReload}
              className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#0B3B2E] px-4 text-sm font-medium text-white transition-colors hover:bg-[#0F513E] dark:bg-[#C5A059] dark:text-[#071310] dark:hover:bg-[#D9BB7C]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>إعادة تحميل</span>
            </button>
            <button
              type="button"
              onClick={this.handleResetCache}
              className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#0F513E]/15 bg-[#F4F6F4] px-4 text-sm font-medium text-[#0B3B2E] transition-colors hover:bg-[#E7EDE9] dark:border-[#C5A059]/25 dark:bg-[#071310] dark:text-[#D9BB7C] dark:hover:bg-[#132B24]"
            >
              <Trash2 className="h-4 w-4" />
              <span>مسح الذاكرة المؤقتة</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
