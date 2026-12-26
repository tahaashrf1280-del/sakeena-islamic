import React, {useEffect, useMemo, useState} from 'react';
import {
  Bookmark,
  BookOpen,
  ChevronLeft,
  Compass,
  Layers,
  Loader2,
  NotebookPen,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  getJuzNameAr,
  getWirdRangeForDay,
  JUZ_START_PAGES,
  SURAH_START_PAGES,
  TOTAL_MUSHAF_PAGES,
} from '../data/mushaf';
import {BookmarkItem, KhatmaItem, ReflectionNote, SurahMeta} from '../types';
import {toArabicDigits} from '../utils/arabic';
import {KhatmaPanel} from './KhatmaPanel';
import {MushafReader} from './MushafReader';

interface QuranViewProps {
  bookmark: BookmarkItem | null;
  onSaveBookmark: (bm: BookmarkItem) => void;
  autoOpenBookmarkSignal: number;
  onFullscreenChange?: (isFullscreen: boolean) => void;
  onExitToHome?: () => void;
}

type QuranSubTab = 'hub' | 'khatma' | 'reader';
type HubIndexTab = 'surahs' | 'juz' | 'bookmarks';

function normalizeArabicSearch(input: string): string {
  return input
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .trim()
    .toLowerCase();
}

function getJuzNumberForPage(page: number): number {
  let current = 1;
  for (const item of JUZ_START_PAGES) {
    if (page >= item.page) {
      current = item.juz;
    } else {
      break;
    }
  }
  return current;
}

function getSurahNumberForPage(page: number): number {
  let current = 1;
  for (let num = 1; num <= 114; num++) {
    const start = SURAH_START_PAGES[num];
    if (start !== undefined && page >= start) {
      current = num;
    }
  }
  return current;
}

export const QuranView: React.FC<QuranViewProps> = ({
  bookmark,
  onSaveBookmark,
  autoOpenBookmarkSignal,
  onFullscreenChange,
  onExitToHome,
}) => {
  const [subTab, setSubTab] = useState<QuranSubTab>('hub');
  const [hubIndexTab, setHubIndexTab] = useState<HubIndexTab>('surahs');
  const [searchQuery, setSearchQuery] = useState('');
  const [surahs, setSurahs] = useState<SurahMeta[]>([]);
  const [loadingSurahs, setLoadingSurahs] = useState(false);

  useEffect(() => {
    onFullscreenChange?.(subTab === 'reader');
    return () => {
      onFullscreenChange?.(false);
    };
  }, [subTab, onFullscreenChange]);

  // Current Mushaf page (1..604), persisted in localStorage
  const [pageNumber, setPageNumber] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('sakinah_mushaf_last_page'));
      if (saved >= 1 && saved <= TOTAL_MUSHAF_PAGES) return saved;
    } catch {
      // Ignore
    }
    return bookmark?.pageNumber && bookmark.pageNumber >= 1
      ? bookmark.pageNumber
      : 1;
  });

  // Khatmas persisted in localStorage
  const [khatmas, setKhatmas] = useState<KhatmaItem[]>(() => {
    try {
      const saved = localStorage.getItem('sakinah_khatmas');
      return saved ? (JSON.parse(saved) as KhatmaItem[]) : [];
    } catch {
      return [];
    }
  });

  // Personal reflection notes persisted in localStorage
  const [notes, setNotes] = useState<ReflectionNote[]>(() => {
    try {
      const saved = localStorage.getItem('sakinah_quran_notes');
      return saved ? (JSON.parse(saved) as ReflectionNote[]) : [];
    } catch {
      return [];
    }
  });

  const [activeKhatmaId, setActiveKhatmaId] = useState<string | null>(null);
  const [openTafsirSignal, setOpenTafsirSignal] = useState(0);

  // Load 114 surah metadata once for quick search & index
  useEffect(() => {
    try {
      const cached = localStorage.getItem('sakinah_surah_list');
      if (cached) {
        const parsed = JSON.parse(cached) as SurahMeta[];
        if (Array.isArray(parsed) && parsed.length === 114) {
          setSurahs(parsed);
          return;
        }
      }
    } catch {
      // Ignore
    }
    setLoadingSurahs(true);
    fetch('https://api.alquran.cloud/v1/surah')
      .then((r) => r.json())
      .then((json) => {
        if (json.code === 200 && Array.isArray(json.data)) {
          setSurahs(json.data);
          try {
            localStorage.setItem('sakinah_surah_list', JSON.stringify(json.data));
          } catch {
            // Ignore
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoadingSurahs(false));
  }, []);

  // Persist current page
  const handleChangePage = (nextPage: number) => {
    const safe = Math.min(TOTAL_MUSHAF_PAGES, Math.max(1, nextPage));
    setPageNumber(safe);
    try {
      localStorage.setItem('sakinah_mushaf_last_page', String(safe));
    } catch {
      // Ignore
    }
  };

  const openReaderAtPage = (targetPage: number, khatmaId?: string) => {
    if (khatmaId) setActiveKhatmaId(khatmaId);
    handleChangePage(targetPage);
    setSubTab('reader');
  };

  // Persist Khatmas
  const persistKhatmas = (next: KhatmaItem[]) => {
    setKhatmas(next);
    try {
      localStorage.setItem('sakinah_khatmas', JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  // Persist Notes
  const persistNotes = (next: ReflectionNote[]) => {
    setNotes(next);
    try {
      localStorage.setItem('sakinah_quran_notes', JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  // Resume bookmark triggered from HomeView
  useEffect(() => {
    if (autoOpenBookmarkSignal > 0 && bookmark?.pageNumber) {
      handleChangePage(bookmark.pageNumber);
      setSubTab('reader');
    }
  }, [autoOpenBookmarkSignal, bookmark]);

  const handleCreateKhatma = (k: KhatmaItem) => {
    const next = [k, ...khatmas];
    persistKhatmas(next);
    setActiveKhatmaId(k.id);
  };

  const handleCompleteKhatmaDay = (id: string) => {
    const next = khatmas.map((k) => {
      if (k.id !== id) return k;
      if (k.completedDays >= k.totalDays) return k;
      const newCompleted = k.completedDays + 1;
      const isDone = newCompleted >= k.totalDays;
      return {
        ...k,
        completedDays: newCompleted,
        currentDay: isDone ? k.totalDays : k.currentDay + 1,
        completedAt: isDone ? new Date().toLocaleDateString('ar-EG') : undefined,
      };
    });
    persistKhatmas(next);
  };

  const handleUndoKhatmaDay = (id: string) => {
    const next = khatmas.map((k) => {
      if (k.id !== id) return k;
      if (k.completedDays <= 0) return k;
      return {
        ...k,
        completedDays: k.completedDays - 1,
        currentDay: Math.max(1, k.completedDays),
        completedAt: undefined,
      };
    });
    persistKhatmas(next);
  };

  const handleDeleteKhatma = (id: string) => {
    const next = khatmas.filter((k) => k.id !== id);
    persistKhatmas(next);
    if (activeKhatmaId === id) {
      setActiveKhatmaId(null);
    }
  };

  const handleAddNote = (note: ReflectionNote) => {
    persistNotes([note, ...notes]);
  };

  const handleDeleteNote = (noteId: string) => {
    persistNotes(notes.filter((n) => n.id !== noteId));
  };

  const activeKhatma =
    khatmas.find((k) => k.id === activeKhatmaId && k.completedDays < k.totalDays) ||
    khatmas.find((k) => k.completedDays < k.totalDays) ||
    null;

  const activeKhatmaCount = khatmas.filter(
    (k) => k.completedDays < k.totalDays,
  ).length;

  const currentJuzNumber = useMemo(
    () => getJuzNumberForPage(pageNumber),
    [pageNumber],
  );
  const currentSurahNumber = useMemo(
    () => getSurahNumberForPage(pageNumber),
    [pageNumber],
  );
  const currentSurahMeta = useMemo(
    () => surahs.find((s) => s.number === currentSurahNumber) || null,
    [surahs, currentSurahNumber],
  );

  const activeWirdRange = useMemo(() => {
    if (!activeKhatma) return null;
    const day = Math.min(activeKhatma.totalDays, activeKhatma.currentDay);
    return {
      day,
      ...getWirdRangeForDay(
        activeKhatma.startPage,
        activeKhatma.totalDays,
        day,
        activeKhatma.pagesPerDay,
      ),
    };
  }, [activeKhatma]);

  const khatmaProgressPct = activeKhatma
    ? Math.min(
        100,
        Math.round((activeKhatma.completedDays / Math.max(1, activeKhatma.totalDays)) * 100),
      )
    : Math.min(100, Math.round((pageNumber / TOTAL_MUSHAF_PAGES) * 100));

  const filteredSurahs = useMemo(() => {
    const raw = searchQuery.trim();
    if (!raw) return surahs;
    const norm = normalizeArabicSearch(raw);
    const asNum = Number(raw);
    return surahs.filter((s) => {
      if (!Number.isNaN(asNum) && asNum > 0 && s.number === asNum) return true;
      const startPage = SURAH_START_PAGES[s.number];
      if (!Number.isNaN(asNum) && startPage === asNum) return true;
      return (
        normalizeArabicSearch(s.name).includes(norm) ||
        s.englishName.toLowerCase().includes(norm)
      );
    });
  }, [surahs, searchQuery]);

  const savedItemsCount = (bookmark ? 1 : 0) + notes.length;

  // Full-screen Mushaf reading view
  if (subTab === 'reader') {
    return (
      <MushafReader
        pageNumber={pageNumber}
        onChangePage={handleChangePage}
        surahs={surahs}
        bookmark={bookmark}
        onSaveBookmark={onSaveBookmark}
        notes={notes}
        onAddNote={handleAddNote}
        onDeleteNote={handleDeleteNote}
        activeKhatma={activeKhatma}
        onCompleteKhatmaDay={handleCompleteKhatmaDay}
        openTafsirSignal={openTafsirSignal}
        onExitToHub={() => setSubTab('hub')}
        onExitToKhatma={() => setSubTab('khatma')}
        onExitToHome={onExitToHome}
      />
    );
  }

  return (
    <div dir="rtl" className="space-y-4">
      {/* Compact segmented switcher between Quran Hub & Khatma tracker */}
      <div className="mx-auto grid max-w-md grid-cols-2 gap-1 rounded-2xl border border-[#0F513E]/10 bg-white p-1 dark:border-[#C5A059]/15 dark:bg-[#0E211C]">
        <button
          type="button"
          onClick={() => setSubTab('hub')}
          className={`min-h-[40px] whitespace-nowrap rounded-xl text-xs font-semibold transition-colors sm:text-sm ${
            subTab === 'hub'
              ? 'bg-[#0B3B2E] text-white dark:bg-[#C5A059] dark:text-[#071310]'
              : 'text-[#476058] hover:text-[#0B3B2E] dark:text-[#9BB2A8] dark:hover:text-[#EAF0EC]'
          }`}
        >
          المصحف الشريف
        </button>

        <button
          type="button"
          onClick={() => setSubTab('khatma')}
          className={`min-h-[40px] whitespace-nowrap rounded-xl text-xs font-semibold transition-colors sm:text-sm ${
            subTab === 'khatma'
              ? 'bg-[#0B3B2E] text-white dark:bg-[#C5A059] dark:text-[#071310]'
              : 'text-[#476058] hover:text-[#0B3B2E] dark:text-[#9BB2A8] dark:hover:text-[#EAF0EC]'
          }`}
        >
          الختمات
          {activeKhatmaCount > 0
            ? ` (${toArabicDigits(activeKhatmaCount)})`
            : ''}
        </button>
      </div>

      {subTab === 'khatma' ? (
        <KhatmaPanel
          khatmas={khatmas}
          notes={notes}
          onCreateKhatma={handleCreateKhatma}
          onCompleteDay={handleCompleteKhatmaDay}
          onUndoDay={handleUndoKhatmaDay}
          onDeleteKhatma={handleDeleteKhatma}
          onDeleteNote={handleDeleteNote}
          onOpenPage={(targetPage, opts) => {
            if (opts?.khatmaId) setActiveKhatmaId(opts.khatmaId);
            handleChangePage(targetPage);
            setSubTab('reader');
            if (opts?.openTafsir) {
              setOpenTafsirSignal((s) => s + 1);
            }
          }}
        />
      ) : (
        <div className="space-y-4">
          {/* Resume Last Reading / Active Khatma Hero Card */}
          <section className="relative overflow-hidden rounded-3xl border border-[#C5A059]/25 bg-gradient-to-bl from-[#0B3B2E] via-[#0E4636] to-[#082B22] p-5 text-white shadow-sm sm:p-6 dark:border-[#C5A059]/30 dark:from-[#0E2A22] dark:via-[#0B231C] dark:to-[#071813]">
            {/* Subtle warm gold corner glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-12 -top-12 h-40 w-40 rounded-full bg-[#C5A059]/18 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-16 right-4 h-36 w-36 rounded-full bg-[#1C7A5C]/25 blur-2xl"
            />

            <div className="relative z-10 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#E8CF96]">
                    <span className="inline-flex items-center gap-1 font-medium">
                      <BookOpen className="h-3.5 w-3.5" />
                      {pageNumber > 1 ? 'متابعة آخر قراءة' : 'مصحف المدينة المنورة'}
                    </span>
                    {activeKhatma && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#C5A059]/35 bg-[#C5A059]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#F5E4BC]">
                        <Sparkles className="h-3 w-3" />
                        ختمة نشطة
                      </span>
                    )}
                  </div>

                  <h2 className="font-quran text-2xl font-bold leading-relaxed text-[#FFF9EC] sm:text-3xl">
                    {currentSurahMeta
                      ? currentSurahMeta.name
                      : `صفحة ${toArabicDigits(pageNumber)}`}
                  </h2>

                  <p className="text-xs text-white/80 sm:text-sm">
                    {getJuzNameAr(currentJuzNumber)} · صفحة{' '}
                    <span className="font-semibold tabular-nums text-[#F3E2B6]">
                      {toArabicDigits(pageNumber)}
                    </span>{' '}
                    من {toArabicDigits(TOTAL_MUSHAF_PAGES)}
                  </p>
                </div>

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#C5A059]/35 bg-white/10 text-[#EED59B] backdrop-blur-xs">
                  <BookOpen className="h-6 w-6" />
                </div>
              </div>

              {/* Active Khatma progress or overall Mushaf reading progress */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-white/80 sm:text-xs">
                  <span className="truncate">
                    {activeKhatma && activeWirdRange
                      ? `${activeKhatma.title} — ورد اليوم ${toArabicDigits(activeWirdRange.day)} (ص ${toArabicDigits(activeWirdRange.fromPage)}–${toArabicDigits(activeWirdRange.toPage)})`
                      : 'التقدم في قراءة المصحف الشريف'}
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums text-[#F3E2B6]">
                    {toArabicDigits(khatmaProgressPct)}٪
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-[#D9BB7C] to-[#C5A059] transition-all duration-500"
                    style={{width: `${Math.max(2, khatmaProgressPct)}%`}}
                  />
                </div>
              </div>

              {/* Primary Open Mushaf Actions */}
              <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => openReaderAtPage(pageNumber)}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-[#D9BB7C] px-5 text-sm font-bold text-[#07261D] shadow-sm transition-transform hover:bg-[#E4C98F] active:scale-[0.98] sm:flex-initial"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>{pageNumber > 1 ? 'متابعة القراءة' : 'فتح المصحف'}</span>
                </button>

                {activeKhatma && activeWirdRange && (
                  <button
                    type="button"
                    onClick={() =>
                      openReaderAtPage(activeWirdRange.fromPage, activeKhatma.id)
                    }
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl border border-[#C5A059]/45 bg-white/10 px-4 text-xs font-semibold text-[#FFF4D6] transition-colors hover:bg-white/18 sm:text-sm"
                  >
                    <Compass className="h-4 w-4 text-[#D9BB7C]" />
                    <span>ورد اليوم</span>
                  </button>
                )}

                {bookmark && bookmark.pageNumber !== pageNumber && (
                  <button
                    type="button"
                    onClick={() => openReaderAtPage(bookmark.pageNumber)}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl border border-white/20 bg-white/8 px-3.5 text-xs font-medium text-white/95 transition-colors hover:bg-white/16"
                  >
                    <Bookmark className="h-3.5 w-3.5 text-[#D9BB7C]" />
                    <span>العلامة (ص {toArabicDigits(bookmark.pageNumber)})</span>
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* 3-Tab Index Section: Surahs / Juz / Bookmarks */}
          <section className="overflow-hidden rounded-3xl border border-[#0F513E]/10 bg-white shadow-xs dark:border-[#C5A059]/15 dark:bg-[#0E211C]">
            {/* Tab Bar */}
            <div
              role="tablist"
              aria-label="فهرس المصحف الشريف"
              className="grid grid-cols-3 border-b border-[#0F513E]/10 bg-[#FAF8F2] p-1.5 dark:border-[#C5A059]/15 dark:bg-[#0A1915]"
            >
              {(
                [
                  {key: 'surahs', label: 'السور', icon: BookOpen},
                  {key: 'juz', label: 'الأجزاء', icon: Layers},
                  {
                    key: 'bookmarks',
                    label:
                      savedItemsCount > 0
                        ? `العلامات (${toArabicDigits(savedItemsCount)})`
                        : 'العلامات',
                    icon: Bookmark,
                  },
                ] as const
              ).map(({key, label, icon: Icon}) => {
                const isActive = hubIndexTab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setHubIndexTab(key)}
                    className={`flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 text-xs font-semibold transition-colors sm:text-sm ${
                      isActive
                        ? 'bg-white text-[#0B3B2E] shadow-xs ring-1 ring-[#0F513E]/10 dark:bg-[#132E26] dark:text-[#F3E6C9] dark:ring-[#C5A059]/25'
                        : 'text-[#5A7068] hover:text-[#0B3B2E] dark:text-[#90A89E] dark:hover:text-[#EAF0EC]'
                    }`}
                  >
                    <Icon
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isActive ? 'text-[#B48A3B] dark:text-[#D9BB7C]' : ''
                      }`}
                    />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab Panel Content */}
            <div className="p-3.5 sm:p-4">
              {hubIndexTab === 'surahs' && (
                <div className="space-y-3">
                  {/* Search box */}
                  <div className="relative">
                    <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B8078] dark:text-[#86A095]" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="ابحث باسم السورة أو رقمها أو رقم الصفحة..."
                      className="min-h-[42px] w-full rounded-2xl border border-[#0F513E]/12 bg-[#FAF8F2] py-2 pl-9 pr-10 text-sm text-[#0B3B2E] placeholder:text-[#788D85] focus:border-[#C5A059] focus:outline-none dark:border-[#C5A059]/20 dark:bg-[#081511] dark:text-[#EAF0EC] dark:placeholder:text-[#6E897E]"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="مسح البحث"
                        className="absolute left-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#6B8078] hover:bg-black/5 dark:text-[#8FA89E] dark:hover:bg-white/10"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {loadingSurahs && surahs.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-2 py-12 text-sm text-[#5E746C] dark:text-[#96AEA4]">
                      <Loader2 className="h-6 w-6 animate-spin text-[#C5A059]" />
                      <span>جارٍ تحميل فهرس السور...</span>
                    </div>
                  ) : filteredSurahs.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#0F513E]/15 py-10 text-center text-sm text-[#5E746C] dark:border-[#C5A059]/20 dark:text-[#96AEA4]">
                      {surahs.length === 0
                        ? 'تعذّر تحميل فهرس السور حالياً. يمكنك فتح المصحف مباشرة أو تصفح الأجزاء.'
                        : 'لا توجد سورة مطابقة للبحث.'}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {filteredSurahs.map((s) => {
                        const startPage = SURAH_START_PAGES[s.number] || 1;
                        const isCurrent = s.number === currentSurahNumber;
                        return (
                          <button
                            key={s.number}
                            type="button"
                            onClick={() => openReaderAtPage(startPage)}
                            className={`group flex min-h-[58px] items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-right transition-colors ${
                              isCurrent
                                ? 'border-[#C5A059]/55 bg-[#FBF6E8] dark:border-[#C5A059]/45 dark:bg-[#172B23]'
                                : 'border-[#0F513E]/8 bg-[#FAF8F2]/60 hover:border-[#C5A059]/45 hover:bg-[#FAF5E6] dark:border-[#C5A059]/10 dark:bg-[#0A1915]/70 dark:hover:border-[#C5A059]/35 dark:hover:bg-[#12261F]'
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              <span
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold tabular-nums transition-colors ${
                                  isCurrent
                                    ? 'bg-[#0B3B2E] text-[#F3E6C9] dark:bg-[#C5A059] dark:text-[#071310]'
                                    : 'bg-[#0B3B2E]/8 text-[#0B3B2E] group-hover:bg-[#0B3B2E] group-hover:text-white dark:bg-[#C5A059]/14 dark:text-[#E5CA8E] dark:group-hover:bg-[#C5A059] dark:group-hover:text-[#071310]'
                                }`}
                              >
                                {toArabicDigits(s.number)}
                              </span>
                              <div className="min-w-0">
                                <p className="font-quran truncate text-lg font-bold leading-tight text-[#0B3B2E] dark:text-[#F3EFE3]">
                                  {s.name}
                                </p>
                                <p className="mt-0.5 text-[11px] text-[#60766E] dark:text-[#8CA59B]">
                                  {s.revelationType === 'Meccan'
                                    ? 'مكية'
                                    : 'مدنية'}{' '}
                                  · {toArabicDigits(s.numberOfAyahs)} آية
                                </p>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1 text-xs font-semibold tabular-nums text-[#8A6D33] dark:text-[#D9BB7C]">
                              <span>ص {toArabicDigits(startPage)}</span>
                              <ChevronLeft className="h-3.5 w-3.5 opacity-60" />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {hubIndexTab === 'juz' && (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {JUZ_START_PAGES.map((item) => {
                    const isCurrent = item.juz === currentJuzNumber;
                    return (
                      <button
                        key={item.juz}
                        type="button"
                        onClick={() => openReaderAtPage(item.page)}
                        className={`flex min-h-[68px] flex-col justify-between rounded-2xl border p-3 text-right transition-colors ${
                          isCurrent
                            ? 'border-[#C5A059]/60 bg-[#FBF6E8] dark:border-[#C5A059]/45 dark:bg-[#172B23]'
                            : 'border-[#0F513E]/8 bg-[#FAF8F2]/60 hover:border-[#C5A059]/45 hover:bg-[#FAF5E6] dark:border-[#C5A059]/10 dark:bg-[#0A1915]/70 dark:hover:border-[#C5A059]/35 dark:hover:bg-[#12261F]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`flex h-7 min-w-[28px] items-center justify-center rounded-lg px-1.5 text-xs font-bold tabular-nums ${
                              isCurrent
                                ? 'bg-[#0B3B2E] text-[#F3E6C9] dark:bg-[#C5A059] dark:text-[#071310]'
                                : 'bg-[#0B3B2E]/8 text-[#0B3B2E] dark:bg-[#C5A059]/14 dark:text-[#E5CA8E]'
                            }`}
                          >
                            {toArabicDigits(item.juz)}
                          </span>
                          <span className="text-[11px] font-medium tabular-nums text-[#8A6D33] dark:text-[#D9BB7C]">
                            ص {toArabicDigits(item.page)}
                          </span>
                        </div>
                        <p className="mt-2 truncate text-xs font-semibold text-[#0B3B2E] sm:text-sm dark:text-[#F0EDE2]">
                          {item.label}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}

              {hubIndexTab === 'bookmarks' && (
                <div className="space-y-3">
                  {bookmark ? (
                    <button
                      type="button"
                      onClick={() => openReaderAtPage(bookmark.pageNumber)}
                      className="w-full rounded-2xl border border-[#C5A059]/40 bg-[#FBF6E8] p-4 text-right transition-colors hover:border-[#C5A059]/70 dark:border-[#C5A059]/35 dark:bg-[#142921] dark:hover:border-[#C5A059]/60"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0B3B2E] text-[#E5CA8E] dark:bg-[#C5A059] dark:text-[#071310]">
                            <Bookmark className="h-4 w-4" />
                          </span>
                          <div>
                            <p className="text-xs font-semibold text-[#8A6D33] dark:text-[#D9BB7C]">
                              العلامة المرجعية المحفوظة
                            </p>
                            <p className="font-quran text-base font-bold text-[#0B3B2E] dark:text-[#F5F1E6]">
                              {bookmark.surahName} · آية{' '}
                              {toArabicDigits(bookmark.ayahNumber)}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-xl bg-[#0B3B2E]/10 px-2.5 py-1 text-xs font-semibold tabular-nums text-[#0B3B2E] dark:bg-[#C5A059]/20 dark:text-[#F0D9A3]">
                          ص {toArabicDigits(bookmark.pageNumber)}
                        </span>
                      </div>

                      {bookmark.ayahTextPreview && (
                        <p className="font-quran mt-3 line-clamp-2 text-sm leading-loose text-[#3B3322] dark:text-[#DCD7C9]">
                          {bookmark.ayahTextPreview}
                        </p>
                      )}

                      <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#6A7972] dark:text-[#96ACA3]">
                        <span>حُفظت في {bookmark.savedAt}</span>
                        <span className="inline-flex items-center gap-0.5 font-semibold text-[#0B3B2E] dark:text-[#D9BB7C]">
                          فتح الصفحة
                          <ChevronLeft className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </button>
                  ) : null}

                  {notes.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 px-1 text-xs font-semibold text-[#5A7068] dark:text-[#97AFA5]">
                        <NotebookPen className="h-3.5 w-3.5 text-[#B48A3B] dark:text-[#D9BB7C]" />
                        <span>التدبرات والملاحظات ({toArabicDigits(notes.length)})</span>
                      </div>
                      {notes.map((note) => (
                        <div
                          key={note.id}
                          className="flex items-start justify-between gap-2 rounded-2xl border border-[#0F513E]/10 bg-[#FAF8F2]/80 p-3.5 dark:border-[#C5A059]/15 dark:bg-[#0A1915]"
                        >
                          <button
                            type="button"
                            onClick={() => openReaderAtPage(note.pageNumber)}
                            className="min-w-0 flex-1 text-right"
                          >
                            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#0B3B2E] dark:text-[#EED9A5]">
                              <span className="font-quran text-sm">
                                {note.surahName}
                              </span>
                              <span className="text-[11px] font-normal text-[#7B8B84] dark:text-[#8CA39A]">
                                ص {toArabicDigits(note.pageNumber)}
                                {note.ayahNumber
                                  ? ` · آية ${toArabicDigits(note.ayahNumber)}`
                                  : ''}
                              </span>
                            </div>
                            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#435950] sm:text-sm dark:text-[#C9D6D0]">
                              {note.text}
                            </p>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteNote(note.id)}
                            aria-label="حذف الملاحظة"
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[#8C706A] transition-colors hover:bg-red-50 hover:text-red-600 dark:text-[#9CA8A2] dark:hover:bg-red-950/40 dark:hover:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {!bookmark && notes.length === 0 && (
                    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[#0F513E]/15 px-4 py-10 text-center dark:border-[#C5A059]/20">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0B3B2E]/8 text-[#B48A3B] dark:bg-[#C5A059]/12 dark:text-[#D9BB7C]">
                        <Bookmark className="h-6 w-6" />
                      </span>
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-[#0B3B2E] dark:text-[#ECE8DC]">
                          لا توجد علامات مرجعية أو تدبرات بعد
                        </p>
                        <p className="text-xs text-[#647A72] dark:text-[#91A99F]">
                          افتح المصحف والمس الشاشة لإضافة علامة مرجعية أو كتابة
                          تدبّرك في أي صفحة.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openReaderAtPage(pageNumber)}
                        className="mt-1 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0B3B2E] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0F4D3C] dark:bg-[#C5A059] dark:text-[#071310]"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>فتح المصحف الآن</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
