import React from 'react';
import {BookOpen, Compass, HeartHandshake, Home, Library} from 'lucide-react';
import {TabKey} from '../types';

interface BottomNavProps {
  activeTab: TabKey;
  onChange: (tab: TabKey) => void;
}

const NAV_ITEMS: {key: TabKey; label: string; icon: React.ComponentType<{className?: string; strokeWidth?: number}>}[] = [
  {key: 'home', label: 'الرئيسية', icon: Home},
  {key: 'quran', label: 'المصحف', icon: BookOpen},
  {key: 'adhkar', label: 'الأذكار', icon: HeartHandshake},
  {key: 'qibla', label: 'القبلة', icon: Compass},
  {key: 'library', label: 'المكتبة', icon: Library},
];

export const BottomNav: React.FC<BottomNavProps> = ({activeTab, onChange}) => {
  return (
    <nav
      aria-label="التنقل الرئيسي"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#0F513E]/10 bg-white/92 backdrop-blur-md dark:border-[#C5A059]/15 dark:bg-[#0B1C17]/92 pb-safe"
    >
      <div className="mx-auto grid h-16 max-w-5xl grid-cols-5 items-center px-1 sm:px-4">
        {NAV_ITEMS.map(({key, label, icon: Icon}) => {
          const isActive = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onChange(key)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-1 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059] ${
                isActive
                  ? 'text-[#0B3B2E] dark:text-[#D9BB7C]'
                  : 'text-[#556B63] hover:text-[#0F513E] dark:text-[#8CA39A] dark:hover:text-[#D9BB7C]'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-[2.5px] w-8 rounded-full bg-[#C5A059]"
                />
              )}
              <Icon
                className="h-[21px] w-[21px] shrink-0 transition-transform duration-200"
                strokeWidth={isActive ? 2.25 : 1.7}
              />
              <span className="whitespace-nowrap text-[11px] font-medium leading-none tracking-tight">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
