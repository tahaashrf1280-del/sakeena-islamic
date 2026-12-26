import React from 'react';
import {Moon, Sun} from 'lucide-react';
import {PWAInstallButton} from './PWAInstallButton';

interface HeaderBarProps {
  isDark: boolean;
  onToggleTheme: () => void;
  pageTitle: string;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({isDark, onToggleTheme, pageTitle}) => {
  return (
    <header className="pt-safe-header fixed inset-x-0 top-0 z-30 border-b border-[#0F513E]/10 bg-[#F4F6F4]/92 backdrop-blur-md dark:border-[#C5A059]/15 dark:bg-[#071310]/92">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <svg
            width="24"
            height="24"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="shrink-0 text-[#0B3B2E] dark:text-[#D9BB7C]"
          >
            <path
              d="M17.5 4.2A9.8 9.8 0 1 0 23.8 18a8.2 8.2 0 1 1-6.3-13.8Z"
              fill="currentColor"
            />
            <path
              d="M20.5 7.2l.85 1.9 2.05.2-1.55 1.38.45 2.02-1.8-1.08-1.8 1.08.45-2.02-1.55-1.38 2.05-.2.85-1.9Z"
              fill="#C5A059"
            />
          </svg>
          <span className="font-quran text-2xl font-bold leading-none text-[#0B3B2E] dark:text-[#EAF0EC]">
            سكينة
          </span>
        </div>

        <span className="truncate text-sm font-medium text-[#476058] dark:text-[#9BB2A8]">
          {pageTitle}
        </span>

        <div className="flex shrink-0 items-center gap-2">
          <PWAInstallButton />
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'}
            className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-full border border-[#0F513E]/12 bg-white text-[#0B3B2E] transition-colors hover:border-[#C5A059]/60 hover:bg-[#EDF2EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059] dark:border-[#C5A059]/20 dark:bg-[#0E211C] dark:text-[#D9BB7C] dark:hover:bg-[#142F28]"
          >
            {isDark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
          </button>
        </div>
      </div>
    </header>
  );
};
