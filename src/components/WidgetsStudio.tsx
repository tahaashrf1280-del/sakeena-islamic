import React, {useEffect, useMemo, useState} from 'react';
import {
  Bookmark,
  Check,
  Copy,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {INITIAL_WALLPAPERS} from '../data/wallpapers';
import {getWirdRangeForDay} from '../data/mushaf';
import {AladhanData, KhatmaItem, LocationState, PrayerTimesMap} from '../types';
import {
  formatCountdown,
  formatTime12Ar,
  parseTimeToTodayDate,
  PRAYER_LABELS_AR,
  toArabicDigits,
} from '../utils/arabic';

export type WidgetType =
  | 'next_prayer'
  | 'daily_schedule'
  | 'daily_verse'
  | 'khatma_progress';

export type WidgetTheme = 'glass' | 'amoled' | 'emerald' | 'classic_light';
export type NextPrayerShape = 'rounded' | 'circle';

interface StudioConfig {
  selectedWidget: WidgetType | 'all';
  theme: WidgetTheme;
  opacity: number; // 30..100
  wallpaperId: string;
  nextPrayerShape: NextPrayerShape;
  verseIndex: number;
}

interface SavedFavoriteWidget {
  id: string;
  label: string;
  widgetType: WidgetType | 'all';
  theme: WidgetTheme;
  opacity: number;
  wallpaperId: string;
  nextPrayerShape: NextPrayerShape;
  savedAt: string;
}

const STUDIO_STORAGE_KEY = 'sakinah_widget_studio';
const FAVORITES_STORAGE_KEY = 'sakinah_favorite_widgets';

const DAILY_VERSES = [
  {
    text: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    ref: 'سورة الرعد · آية ٢٨',
  },
  {
    text: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    ref: 'سورة الشرح · ٥–٦',
  },
  {
    text: 'وَهُوَ مَعَكُمْ أَيْنَ مَا كُنتُمْ',
    ref: 'سورة الحديد · آية ٤',
  },
  {
    text: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ',
    ref: 'سورة آل عمران · آية ١٧٣',
  },
  {
    text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ · سُبْحَانَ اللَّهِ الْعَظِيمِ',
    ref: 'ذكر نبوي شريف',
  },
  {
    text: 'لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ',
    ref: 'سورة الزمر · آية ٥٣',
  },
];

const WIDGET_OPTIONS: {key: WidgetType | 'all'; label: string; size: string}[] = [
  {key: 'all', label: 'معاينة مجمّعة', size: 'الشاشة كاملة'},
  {key: 'next_prayer', label: 'الصلاة القادمة', size: '٢×٢'},
  {key: 'daily_schedule', label: 'مواقيت اليوم', size: '٤×٢'},
  {key: 'daily_verse', label: 'آية / ذكر اليوم', size: '٤×٢'},
  {key: 'khatma_progress', label: 'تقدم الختمة', size: '٢×٢'},
];

const THEME_OPTIONS: {key: WidgetTheme; label: string; swatch: string}[] = [
  {key: 'glass', label: 'زجاجي شفاف', swatch: 'bg-white/30 backdrop-blur border border-white/50'},
  {key: 'amoled', label: 'داكن AMOLED', swatch: 'bg-[#050505] border border-neutral-700'},
  {key: 'emerald', label: 'زمردي إسلامي', swatch: 'bg-gradient-to-br from-[#0B3B2E] to-[#13604B] border border-[#C5A059]/60'},
  {key: 'classic_light', label: 'فاتح كلاسيكي', swatch: 'bg-[#FAF5E8] border border-[#C5A059]/50'},
];

const DEFAULT_CONFIG: StudioConfig = {
  selectedWidget: 'all',
  theme: 'glass',
  opacity: 82,
  wallpaperId: 'm-starry-mosque',
  nextPrayerShape: 'rounded',
  verseIndex: 0,
};

const FIVE_PRAYERS: (keyof PrayerTimesMap)[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const WidgetsStudio: React.FC = () => {
  const [config, setConfig] = useState<StudioConfig>(() => {
    try {
      const raw = localStorage.getItem(STUDIO_STORAGE_KEY);
      if (raw) return {...DEFAULT_CONFIG, ...JSON.parse(raw)};
    } catch {
      // Ignore
    }
    return DEFAULT_CONFIG;
  });

  const [favorites, setFavorites] = useState<SavedFavoriteWidget[]>(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SavedFavoriteWidget[]) : [];
    } catch {
      return [];
    }
  });

  const [nowTick, setNowTick] = useState(() => Date.now());
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  };

  useEffect(() => {
    try {
      localStorage.setItem(STUDIO_STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore
    }
  }, [config]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Only photo wallpapers make the best crisp phone backdrop previews
  const previewWallpapers = useMemo(
    () =>
      INITIAL_WALLPAPERS.filter((w) => w.imageUrl && (!w.overlayStyle || w.overlayStyle === 'none')).slice(
        0,
        10,
      ),
    [],
  );

  const activeWallpaper = useMemo(
    () =>
      previewWallpapers.find((w) => w.id === config.wallpaperId) ||
      previewWallpapers[0],
    [previewWallpapers, config.wallpaperId],
  );

  // Pull real prayer timings & location from localStorage (fallback gracefully)
  const prayerContext = useMemo(() => {
    let cityName = 'مكة المكرمة';
    let parsed: AladhanData | null = null;
    try {
      const locRaw = localStorage.getItem('sakinah_location');
      if (locRaw) {
        const loc = JSON.parse(locRaw) as LocationState;
        if (loc.nameAr) cityName = loc.nameAr;
      }
      const cacheRaw = localStorage.getItem('sakinah_last_timings');
      if (cacheRaw) {
        const obj = JSON.parse(cacheRaw);
        if (obj?.parsed) parsed = obj.parsed as AladhanData;
      }
    } catch {
      // Ignore
    }

    const timings: PrayerTimesMap = parsed?.timings || {
      Fajr: '05:18',
      Sunrise: '06:38',
      Dhuhr: '12:24',
      Asr: '15:42',
      Maghrib: '18:09',
      Isha: '19:39',
    };

    const now = new Date(nowTick);
    const list = FIVE_PRAYERS.map((k) => ({
      key: k,
      label: PRAYER_LABELS_AR[k],
      timeRaw: timings[k],
      date: parseTimeToTodayDate(timings[k], 0),
    }));

    const nextIdx = list.findIndex((p) => p.date.getTime() > now.getTime());
    const nextItem = nextIdx === -1 ? list[0] : list[nextIdx];
    const nextDate =
      nextIdx === -1 ? parseTimeToTodayDate(list[0].timeRaw, 1) : list[nextIdx].date;
    const remainingSec = Math.max(0, Math.floor((nextDate.getTime() - now.getTime()) / 1000));

    return {
      cityName,
      hijriDateAr: parsed?.hijriDateAr || '١٦ جمادى الآخرة ١٤٤٨ هـ',
      gregorianShort: new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
        day: 'numeric',
        month: 'short',
      }).format(now),
      clockTime: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
      timings,
      nextItem,
      remainingSec,
    };
  }, [nowTick]);

  // Pull real active Khatma progress from localStorage (clean default if none yet)
  const khatmaSummary = useMemo(() => {
    try {
      const raw = localStorage.getItem('sakinah_khatmas');
      if (raw) {
        const list = JSON.parse(raw) as KhatmaItem[];
        const active = list.find((k) => k.completedDays < k.totalDays) || list[0];
        if (active) {
          const percent = Math.min(
            100,
            Math.round((active.completedDays / Math.max(1, active.totalDays)) * 100),
          );
          const range = getWirdRangeForDay(
            active.startPage,
            active.totalDays,
            Math.min(active.totalDays, active.currentDay),
            active.pagesPerDay,
          );
          const pagesLeft = Math.max(1, range.toPage - range.fromPage + 1);
          return {
            title: active.title,
            percent,
            dayLabel: `اليوم ${toArabicDigits(Math.min(active.totalDays, active.currentDay))} / ${toArabicDigits(active.totalDays)}`,
            pagesLabel: `${toArabicDigits(pagesLeft)} صفحة متبقية`,
          };
        }
      }
    } catch {
      // Ignore
    }
    return {
      title: 'ختمة الشهر',
      percent: 40,
      dayLabel: 'اليوم ١٢ / ٣٠',
      pagesLabel: '٢٠ صفحة متبقية',
    };
  }, []);

  const currentVerse = DAILY_VERSES[config.verseIndex % DAILY_VERSES.length];

  // Dynamic inline surface style respecting theme + live opacity slider
  const getWidgetSurfaceStyle = (): {
    style: React.CSSProperties;
    textPrimary: string;
    textMuted: string;
    accent: string;
    highlightBg: string;
    border: string;
    isGlass: boolean;
  } => {
    const a = config.opacity / 100;
    switch (config.theme) {
      case 'glass':
        return {
          style: {
            backgroundColor: `rgba(12, 26, 22, ${Math.min(0.88, a * 0.62)})`,
            backdropFilter: 'blur(18px)',
            WebkitBackdropFilter: 'blur(18px)',
            borderColor: 'rgba(255, 255, 255, 0.24)',
          },
          textPrimary: 'text-white',
          textMuted: 'text-white/75',
          accent: 'text-[#E5C982]',
          highlightBg: 'bg-white/18',
          border: 'border',
          isGlass: true,
        };
      case 'amoled':
        return {
          style: {
            backgroundColor: hexToRgba('#050505', Math.max(0.45, a)),
            borderColor: 'rgba(255, 255, 255, 0.14)',
          },
          textPrimary: 'text-white',
          textMuted: 'text-neutral-400',
          accent: 'text-[#D9BB7C]',
          highlightBg: 'bg-white/12',
          border: 'border',
          isGlass: false,
        };
      case 'emerald':
        return {
          style: {
            background: `linear-gradient(145deg, ${hexToRgba('#0B3B2E', Math.max(0.42, a))} 0%, ${hexToRgba('#06231B', Math.max(0.5, a))} 100%)`,
            borderColor: 'rgba(197, 160, 89, 0.42)',
            backdropFilter: a < 0.9 ? 'blur(12px)' : undefined,
          },
          textPrimary: 'text-[#F8F3E6]',
          textMuted: 'text-[#BDD4CB]',
          accent: 'text-[#E5C982]',
          highlightBg: 'bg-[#C5A059]/24',
          border: 'border',
          isGlass: a < 0.9,
        };
      case 'classic_light':
        return {
          style: {
            backgroundColor: hexToRgba('#FAF5E8', Math.max(0.48, a)),
            borderColor: 'rgba(180, 146, 82, 0.45)',
            backdropFilter: a < 0.9 ? 'blur(14px)' : undefined,
          },
          textPrimary: 'text-[#0B3B2E]',
          textMuted: 'text-[#556B63]',
          accent: 'text-[#9A7835]',
          highlightBg: 'bg-[#0B3B2E]/10',
          border: 'border',
          isGlass: a < 0.9,
        };
    }
  };

  const wStyle = getWidgetSurfaceStyle();

  const handleSaveFavorite = () => {
    const widgetLabel =
      WIDGET_OPTIONS.find((w) => w.key === config.selectedWidget)?.label || 'ويدجت';
    const themeLabel =
      THEME_OPTIONS.find((t) => t.key === config.theme)?.label || '';
    const item: SavedFavoriteWidget = {
      id: `wf_${Date.now()}`,
      label: `${widgetLabel} · ${themeLabel}`,
      widgetType: config.selectedWidget,
      theme: config.theme,
      opacity: config.opacity,
      wallpaperId: config.wallpaperId,
      nextPrayerShape: config.nextPrayerShape,
      savedAt: new Date().toLocaleDateString('ar-EG'),
    };
    const next = [item, ...favorites].slice(0, 8);
    setFavorites(next);
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
    showToast('تم حفظ تصميم الويدجت في المفضلة');
  };

  const handleDeleteFavorite = (id: string) => {
    const next = favorites.filter((f) => f.id !== id);
    setFavorites(next);
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const handleCopyConfig = async () => {
    const payload = {
      app: 'سكينة',
      widget: config.selectedWidget,
      theme: config.theme,
      opacity: `${config.opacity}%`,
      shape: config.nextPrayerShape,
      wallpaper: activeWallpaper?.title,
      city: prayerContext.cityName,
    };
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      showToast('تم نسخ إعدادات الويدجت إلى الحافظة');
    } catch {
      showToast('تعذر النسخ التلقائي — الإعدادات محفوظة في جهازك');
    }
  };

  // Individual Widget Renderers
  const renderNextPrayerWidget = () => {
    const isCircle = config.nextPrayerShape === 'circle';
    return (
      <div
        style={wStyle.style}
        className={`flex aspect-square flex-col items-center justify-between p-3.5 text-center shadow-lg transition-all duration-200 ${wStyle.border} ${
          isCircle ? 'rounded-full p-5' : 'rounded-[24px]'
        }`}
      >
        <span className={`text-[10px] font-medium ${wStyle.accent}`}>الصلاة القادمة</span>
        <div className="space-y-0.5">
          <p className={`text-base font-bold leading-tight ${wStyle.textPrimary}`}>
            {prayerContext.nextItem.label}
          </p>
          <p className={`tabular-nums text-[17px] font-semibold tracking-tight ${wStyle.textPrimary}`}>
            {formatCountdown(prayerContext.remainingSec)}
          </p>
        </div>
        <span className={`tabular-nums text-[10px] ${wStyle.textMuted}`}>
          {formatTime12Ar(prayerContext.nextItem.timeRaw)}
        </span>
      </div>
    );
  };

  const renderKhatmaWidget = () => {
    const r = 28;
    const circ = 2 * Math.PI * r;
    const offset = circ * (1 - khatmaSummary.percent / 100);
    return (
      <div
        style={wStyle.style}
        className={`flex aspect-square flex-col items-center justify-between rounded-[24px] p-3 text-center shadow-lg transition-all duration-200 ${wStyle.border}`}
      >
        <span className={`text-[10px] font-medium ${wStyle.accent}`}>ورد الختمة</span>
        <div className="relative flex h-[66px] w-[66px] items-center justify-center">
          <svg className="-rotate-90" width="66" height="66" viewBox="0 0 66 66" aria-hidden="true">
            <circle
              cx="33"
              cy="33"
              r={r}
              fill="none"
              stroke="currentColor"
              strokeWidth="4.5"
              className="opacity-20"
              style={{color: config.theme === 'classic_light' ? '#0B3B2E' : '#FFFFFF'}}
            />
            <circle
              cx="33"
              cy="33"
              r={r}
              fill="none"
              stroke="#C5A059"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={offset}
            />
          </svg>
          <span className={`absolute tabular-nums text-xs font-bold ${wStyle.textPrimary}`}>
            {toArabicDigits(khatmaSummary.percent)}%
          </span>
        </div>
        <span className={`truncate max-w-full text-[9.5px] ${wStyle.textMuted}`}>
          {khatmaSummary.pagesLabel}
        </span>
      </div>
    );
  };

  const renderDailyScheduleWidget = () => (
    <div
      style={wStyle.style}
      className={`rounded-[24px] p-3.5 shadow-lg transition-all duration-200 ${wStyle.border}`}
    >
      <div className="mb-2.5 flex items-center justify-between gap-2 text-[10px]">
        <div className="min-w-0">
          <p className={`truncate font-semibold ${wStyle.textPrimary}`}>
            {prayerContext.cityName}
          </p>
          <p className={`truncate text-[9px] ${wStyle.textMuted}`}>
            {prayerContext.hijriDateAr}
          </p>
        </div>
        <span className={`shrink-0 text-[9px] ${wStyle.accent}`}>
          {prayerContext.gregorianShort}
        </span>
      </div>
      <div className="grid grid-cols-5 gap-1 text-center">
        {FIVE_PRAYERS.map((k) => {
          const isNext = prayerContext.nextItem.key === k;
          return (
            <div
              key={k}
              className={`rounded-xl px-0.5 py-1.5 ${
                isNext ? wStyle.highlightBg : ''
              }`}
            >
              <p className={`text-[9px] font-medium ${isNext ? wStyle.accent : wStyle.textMuted}`}>
                {PRAYER_LABELS_AR[k]}
              </p>
              <p
                className={`mt-0.5 tabular-nums text-[9.5px] font-semibold ${wStyle.textPrimary}`}
              >
                {prayerContext.timings[k].split(' ')[0]}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderDailyVerseWidget = () => (
    <div
      style={wStyle.style}
      className={`rounded-[24px] px-4 py-3.5 text-center shadow-lg transition-all duration-200 ${wStyle.border}`}
    >
      <div className="mb-1 flex items-center justify-between text-[9.5px]">
        <span className={wStyle.accent}>آية اليوم</span>
        <button
          type="button"
          onClick={() => setConfig((c) => ({...c, verseIndex: c.verseIndex + 1}))}
          aria-label="تغيير الآية"
          className={`flex h-5 w-5 items-center justify-center rounded-full opacity-75 hover:opacity-100 ${wStyle.textPrimary}`}
        >
          <RefreshCw className="h-3 w-3" />
        </button>
      </div>
      <p className={`font-quran text-[15px] font-bold leading-relaxed ${wStyle.textPrimary}`}>
        ﴿ {currentVerse.text} ﴾
      </p>
      <p className={`mt-1 text-[9.5px] ${wStyle.textMuted}`}>{currentVerse.ref}</p>
    </div>
  );

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed left-1/2 top-20 z-[60] -translate-x-1/2 whitespace-nowrap rounded-full bg-[#0B3B2E] px-5 py-2 text-xs font-medium text-[#F3E6C9] shadow-lg dark:bg-[#C5A059] dark:text-[#071310]">
          {toast}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Realistic Mobile Home Screen Mockup */}
        <section className="flex flex-col items-center lg:col-span-5">
          <div className="relative w-full max-w-[330px] overflow-hidden rounded-[44px] border-[7px] border-[#1E2824] bg-black shadow-2xl dark:border-[#2B3A34]">
            {/* Phone Screen Wallpaper */}
            <div className="relative flex min-h-[600px] flex-col justify-between p-4 pt-3">
              {activeWallpaper?.imageUrl && (
                <img
                  src={activeWallpaper.imageUrl}
                  alt={activeWallpaper.title}
                  referrerPolicy="no-referrer"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                />
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/35"
              />

              {/* Status Bar */}
              <div className="relative z-10 flex items-center justify-between px-2 text-[11px] font-semibold text-white">
                <span className="tabular-nums">{prayerContext.clockTime}</span>
                <div className="h-5 w-20 rounded-full bg-black/80" aria-hidden="true" />
                <span className="tabular-nums text-[10px]">5G</span>
              </div>

              {/* Active Widgets Canvas inside Mockup */}
              <div className="relative z-10 my-auto space-y-3 py-4">
                {config.selectedWidget === 'all' && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      {renderNextPrayerWidget()}
                      {renderKhatmaWidget()}
                    </div>
                    {renderDailyScheduleWidget()}
                    {renderDailyVerseWidget()}
                  </>
                )}

                {config.selectedWidget === 'next_prayer' && (
                  <div className="mx-auto max-w-[175px]">{renderNextPrayerWidget()}</div>
                )}
                {config.selectedWidget === 'khatma_progress' && (
                  <div className="mx-auto max-w-[175px]">{renderKhatmaWidget()}</div>
                )}
                {config.selectedWidget === 'daily_schedule' && renderDailyScheduleWidget()}
                {config.selectedWidget === 'daily_verse' && renderDailyVerseWidget()}
              </div>

              {/* Subtle Phone Bottom Dock */}
              <div className="relative z-10 flex items-center justify-around rounded-3xl bg-white/18 px-3 py-2.5 backdrop-blur-md">
                {['#0F513E', '#C5A059', '#255D4B', '#3E4F49'].map((hex, i) => (
                  <div
                    key={i}
                    className="h-9 w-9 rounded-xl shadow-xs"
                    style={{backgroundColor: hex, opacity: 0.9}}
                    aria-hidden="true"
                  />
                ))}
              </div>
            </div>
          </div>
          <p className="mt-3 text-center text-xs text-[#6B7F77] dark:text-[#8CA39A]">
            معاينة مباشرة لشاشتك الرئيسية · الخلفية: {activeWallpaper?.title}
          </p>
        </section>

        {/* Live Customization Panel */}
        <section className="space-y-5 rounded-3xl border border-[#0F513E]/10 bg-white p-5 sm:p-6 dark:border-[#C5A059]/15 dark:bg-[#0E211C] lg:col-span-7">
          <div>
            <h2 className="text-lg font-semibold text-[#0B3B2E] dark:text-[#F3E6C9]">
              استوديو الويدجات
            </h2>
            <p className="text-xs text-[#556B63] dark:text-[#8CA39A]">
              خصّص شكل وشفافية الويدجات وجرّب تناسقها مع خلفياتك الإسلامية
            </p>
          </div>

          {/* 1. Widget Type Selector */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#9A7835] dark:text-[#D9BB7C]">
              ١. اختر الويدجت للمعاينة
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {WIDGET_OPTIONS.map((opt) => {
                const active = config.selectedWidget === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setConfig((c) => ({...c, selectedWidget: opt.key}))}
                    className={`flex min-h-[48px] flex-col items-start justify-center rounded-xl border px-3 py-2 text-right transition-colors ${
                      active
                        ? 'border-[#0B3B2E] bg-[#0B3B2E] text-white dark:border-[#C5A059] dark:bg-[#C5A059] dark:text-[#071310]'
                        : 'border-[#0F513E]/12 bg-[#FAFBF9] text-[#284239] hover:border-[#C5A059]/50 dark:border-[#C5A059]/15 dark:bg-[#081713] dark:text-[#D7E2DC]'
                    }`}
                  >
                    <span className="text-xs font-semibold">{opt.label}</span>
                    <span className="text-[10px] opacity-80">{opt.size}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Next Prayer Shape toggle (circle vs rounded rectangle) */}
          {(config.selectedWidget === 'next_prayer' || config.selectedWidget === 'all') && (
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#FAFBF9] px-4 py-3 dark:bg-[#081713]">
              <span className="text-xs font-medium text-[#0B3B2E] dark:text-[#EAF0EC]">
                شكل ويدجت الصلاة القادمة:
              </span>
              <div className="flex items-center gap-1 rounded-xl bg-[#EBF0EC] p-1 dark:bg-[#0E211C]">
                {(
                  [
                    {key: 'rounded', label: 'مستطيل عصري'},
                    {key: 'circle', label: 'دائري'},
                  ] as const
                ).map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => setConfig((c) => ({...c, nextPrayerShape: s.key}))}
                    className={`min-h-[32px] whitespace-nowrap rounded-lg px-3 text-[11px] font-medium transition-colors ${
                      config.nextPrayerShape === s.key
                        ? 'bg-[#0B3B2E] text-white dark:bg-[#C5A059] dark:text-[#071310]'
                        : 'text-[#476058] dark:text-[#9BB2A8]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 2. Theme Selection */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#9A7835] dark:text-[#D9BB7C]">
              ٢. مظهر الويدجت (Theme)
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {THEME_OPTIONS.map((t) => {
                const active = config.theme === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setConfig((c) => ({...c, theme: t.key}))}
                    className={`flex min-h-[54px] items-center gap-2 rounded-xl border px-2.5 py-2 text-right transition-colors ${
                      active
                        ? 'border-[#0B3B2E] bg-[#0B3B2E]/[0.06] dark:border-[#C5A059] dark:bg-[#C5A059]/15'
                        : 'border-[#0F513E]/12 bg-[#FAFBF9] hover:border-[#C5A059]/50 dark:border-[#C5A059]/15 dark:bg-[#081713]'
                    }`}
                  >
                    <span className={`h-6 w-6 shrink-0 rounded-lg ${t.swatch}`} aria-hidden="true" />
                    <span className="text-[11px] font-medium text-[#0B3B2E] dark:text-[#EAF0EC]">
                      {t.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Opacity Slider */}
          <div className="space-y-2 rounded-2xl border border-[#0F513E]/10 bg-[#FAFBF9] p-4 dark:border-[#C5A059]/15 dark:bg-[#081713]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#0B3B2E] dark:text-[#EAF0EC]">
                درجة شفافية الويدجت
              </span>
              <span className="tabular-nums font-semibold text-[#0B3B2E] dark:text-[#D9BB7C]">
                {toArabicDigits(config.opacity)}%
              </span>
            </div>
            <input
              type="range"
              min={30}
              max={100}
              value={config.opacity}
              onChange={(e) => setConfig((c) => ({...c, opacity: Number(e.target.value)}))}
              aria-label="درجة شفافية الويدجت"
              className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[#0B3B2E]/15 accent-[#C5A059] dark:bg-white/15"
            />
          </div>

          {/* 4. Wallpaper Preview Picker */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#9A7835] dark:text-[#D9BB7C]">
              ٣. خلفية المعاينة
            </label>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {previewWallpapers.map((wp) => {
                const active = wp.id === config.wallpaperId;
                return (
                  <button
                    key={wp.id}
                    type="button"
                    onClick={() => setConfig((c) => ({...c, wallpaperId: wp.id}))}
                    title={wp.title}
                    aria-label={wp.title}
                    className={`relative h-16 w-11 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                      active
                        ? 'border-[#C5A059] scale-105 shadow-md'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={wp.imageUrl}
                      alt={wp.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    {active && (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/25 text-white">
                        <Check className="h-3.5 w-3.5" strokeWidth={3} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 border-t border-[#0F513E]/10 pt-4 dark:border-[#C5A059]/12">
            <button
              type="button"
              onClick={handleSaveFavorite}
              className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#0B3B2E] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0F513E] sm:text-sm dark:bg-[#C5A059] dark:text-[#071310] dark:hover:bg-[#D9BB7C]"
            >
              <Bookmark className="h-4 w-4" />
              <span>حفظ كويدجت مفضل</span>
            </button>
            <button
              type="button"
              onClick={handleCopyConfig}
              className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-2xl border border-[#0F513E]/18 px-4 text-xs font-semibold text-[#0B3B2E] transition-colors hover:bg-[#F4F6F4] sm:text-sm dark:border-[#C5A059]/25 dark:text-[#F3E6C9] dark:hover:bg-[#142F28]"
            >
              <Copy className="h-4 w-4" />
              <span>نسخ إعدادات الويدجت</span>
            </button>
          </div>
        </section>
      </div>

      {/* Saved Favorite Widgets */}
      {favorites.length > 0 && (
        <section className="rounded-3xl border border-[#0F513E]/10 bg-white p-5 sm:p-6 dark:border-[#C5A059]/15 dark:bg-[#0E211C]">
          <h3 className="mb-3 text-sm font-semibold text-[#0B3B2E] dark:text-[#EAF0EC]">
            الويدجات المفضلة المحفوظة
          </h3>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {favorites.map((fav) => (
              <div
                key={fav.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#0F513E]/10 bg-[#FAFBF9] px-3.5 py-3 dark:border-[#C5A059]/15 dark:bg-[#081713]"
              >
                <button
                  type="button"
                  onClick={() =>
                    setConfig((c) => ({
                      ...c,
                      selectedWidget: fav.widgetType,
                      theme: fav.theme,
                      opacity: fav.opacity,
                      wallpaperId: fav.wallpaperId,
                      nextPrayerShape: fav.nextPrayerShape,
                    }))
                  }
                  className="min-w-0 flex-1 text-right"
                >
                  <p className="truncate text-xs font-semibold text-[#0B3B2E] dark:text-[#F3E6C9]">
                    {fav.label}
                  </p>
                  <p className="text-[11px] text-[#6B7F77] dark:text-[#8CA39A]">
                    شفافية {toArabicDigits(fav.opacity)}% · {fav.savedAt}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteFavorite(fav.id)}
                  aria-label="حذف الويدجت المحفوظ"
                  className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg text-[#6B7F77] hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/30 dark:hover:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
