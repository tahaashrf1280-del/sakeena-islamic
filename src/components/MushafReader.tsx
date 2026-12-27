import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpenText,
  Check,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  List,
  Loader2,
  Minus,
  NotebookPen,
  Plus,
  Search,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import {
  getJuzNameAr,
  getWirdRangeForDay,
  JUZ_START_PAGES,
  SURAH_START_PAGES,
  TOTAL_MUSHAF_PAGES,
} from '../data/mushaf';
import {
  BookmarkItem,
  KhatmaItem,
  MushafAyah,
  MushafPageData,
  ReflectionNote,
  SurahMeta,
} from '../types';
import {toArabicDigits} from '../utils/arabic';

interface MushafReaderProps {
  pageNumber: number;
  onChangePage: (page: number) => void;
  surahs: SurahMeta[];
  bookmark: BookmarkItem | null;
  onSaveBookmark: (bm: BookmarkItem) => void;
  notes: ReflectionNote[];
  onAddNote: (note: ReflectionNote) => void;
  onDeleteNote: (noteId: string) => void;
  activeKhatma: KhatmaItem | null;
  onCompleteKhatmaDay: (id: string) => void;
  openTafsirSignal: number;
  onExitToHub: () => void;
  onExitToKhatma: () => void;
  onExitToHome?: () => void;
}

interface PageSegment {
  surah: MushafAyah['surah'];
  showBanner: boolean;
  showBismillah: boolean;
  ayahs: MushafAyah[];
}

interface FlipSnapshot {
  pageNumber: number;
  data: MushafPageData;
  direction: 'next' | 'prev';
}

const BISMILLAH = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
const FLIP_DURATION_MS = 520;
const MUSHAF_THEME_STORAGE_KEY = 'sakinah_mushaf_theme';

type MushafTheme = 'classic' | 'emerald' | 'sepia' | 'amoled' | 'light';

interface MushafThemeConfig {
  key: MushafTheme;
  label: string;
  ariaLabel: string;
  themeColorMeta: string;
  backdropClass: string;
  sheetClass: string;
  paperClass: string;
  headerRibbonClass: string;
  headerColorClass: string;
  bannerClass: string;
  bismillahColorClass: string;
  textColorClass: string;
  ayahNumberColorClass: string;
  bookmarkedAyahClass: string;
  focusedAyahClass: string;
  cornerBorderClass: string;
  footerClass: string;
  sideArrowClass: string;
  imgClass: string;
  swatchBgClass: string;
  swatchBorderClass: string;
  swatchAccentClass: string;
  ringOffsetClass: string;
  diamondClass: string;
  toolbarClass: string;
  toolbarDividerClass: string;
  spinePrefix: 'classic' | 'emerald' | 'sepia' | 'light';
  depthPrefix: 'classic' | 'emerald' | 'sepia' | 'amoled' | 'light';
  useSpineShadow: boolean;
}

const MUSHAF_THEMES: Record<MushafTheme, MushafThemeConfig> = {
  classic: {
    key: 'classic',
    label: 'كلاسيكي',
    ariaLabel: 'الوضع الكلاسيكي لمصحف المدينة المنورة',
    themeColorMeta: '#EFE5CE',
    backdropClass: 'bg-[#EFE5CE]',
    sheetClass: 'border-[#1B4D3E]/25 text-[#1A1A1A]',
    paperClass: 'mushaf-paper-classic',
    headerRibbonClass: 'mushaf-header-ribbon-classic',
    headerColorClass: 'bg-[#F5EBD3]/75 text-[#1B4D3E]',
    bannerClass:
      'border-2 border-[#C59B27] bg-gradient-to-l from-[#143D31] via-[#1B4D3E] to-[#143D31] text-[#F9E7B2] shadow-xs',
    bismillahColorClass: 'text-[#1A1A1A]',
    textColorClass: 'text-[#1A1A1A]',
    ayahNumberColorClass: 'text-[#1B4D3E]',
    bookmarkedAyahClass: 'bg-[#E9D49B]/58',
    focusedAyahClass: 'bg-[#C59B27]/22',
    cornerBorderClass: 'border-[#B86B35]/75',
    footerClass: 'border-[#1B4D3E]/30 text-[#1B4D3E]',
    sideArrowClass: 'text-[#1B4D3E]',
    imgClass: 'mushaf-img-classic',
    swatchBgClass: 'bg-[#FBF5E6]',
    swatchBorderClass: 'border-[#1B4D3E]',
    swatchAccentClass: 'bg-[#C59B27]',
    ringOffsetClass: 'ring-offset-[#13382D]',
    diamondClass: 'bg-[#B86B35]',
    toolbarClass: 'border-[#C59B27]/50 bg-[#13382D]/96 text-[#FAF4E8]',
    toolbarDividerClass: 'border-[#E6CFA0]/20',
    spinePrefix: 'classic',
    depthPrefix: 'classic',
    useSpineShadow: true,
  },
  emerald: {
    key: 'emerald',
    label: 'زمردي',
    ariaLabel: 'الوضع الزمردي الداكن',
    themeColorMeta: '#061612',
    backdropClass: 'bg-[#061612]',
    sheetClass: 'border-[#C5A059]/40 text-[#F3EFE3]',
    paperClass: 'mushaf-paper-emerald',
    headerRibbonClass: 'mushaf-header-ribbon-gold',
    headerColorClass: 'bg-[#0F3128]/70 text-[#EED9A5]',
    bannerClass: 'mushaf-header-ribbon-gold bg-[#11362C]/80 text-[#F5E6C4]',
    bismillahColorClass: 'text-[#EED9A5]',
    textColorClass: 'text-[#F3EFE3]',
    ayahNumberColorClass: 'text-[#D9BB7C]',
    bookmarkedAyahClass: 'bg-[#174A3B]/75',
    focusedAyahClass: 'bg-[#C5A059]/28',
    cornerBorderClass: 'border-[#C5A059]/60',
    footerClass: 'border-[#C5A059]/28 text-[#D9BB7C]',
    sideArrowClass: 'text-[#D9BB7C]',
    imgClass: 'mushaf-img-emerald',
    swatchBgClass: 'bg-[#0B241E]',
    swatchBorderClass: 'border-[#C5A059]/80',
    swatchAccentClass: 'bg-[#D9BB7C]',
    ringOffsetClass: 'ring-offset-[#0B3B2E]',
    diamondClass: 'bg-[#C5A059]/75',
    toolbarClass: 'border-[#C5A059]/40 bg-[#0B3B2E]/96 text-white',
    toolbarDividerClass: 'border-white/12',
    spinePrefix: 'emerald',
    depthPrefix: 'emerald',
    useSpineShadow: true,
  },
  sepia: {
    key: 'sepia',
    label: 'ورقي',
    ariaLabel: 'الوضع الورقي الدافئ',
    themeColorMeta: '#EAE0CE',
    backdropClass: 'bg-[#EAE0CE]',
    sheetClass: 'border-[#C7AE82]/80 text-[#2B1E16]',
    paperClass: 'mushaf-paper-sepia',
    headerRibbonClass: 'mushaf-header-ribbon-gold',
    headerColorClass: 'bg-[#EDE1CB]/80 text-[#523A24]',
    bannerClass:
      'mushaf-header-ribbon-gold bg-gradient-to-l from-[#ECE0C9]/80 via-[#FBF5EA] to-[#ECE0C9]/80 text-[#3B2618]',
    bismillahColorClass: 'text-[#3A2618]',
    textColorClass: 'text-[#2B1E16]',
    ayahNumberColorClass: 'text-[#9A722B]',
    bookmarkedAyahClass: 'bg-[#E9D3A1]/62',
    focusedAyahClass: 'bg-[#C5A059]/26',
    cornerBorderClass: 'border-[#B89352]/65',
    footerClass: 'border-[#B89352]/40 text-[#63482B]',
    sideArrowClass: 'text-[#5C4326]',
    imgClass: 'mushaf-img-sepia',
    swatchBgClass: 'bg-[#F6EFE2]',
    swatchBorderClass: 'border-[#B89352]',
    swatchAccentClass: 'bg-[#6E4D2C]',
    ringOffsetClass: 'ring-offset-[#2A1E15]',
    diamondClass: 'bg-[#B89352]/80',
    toolbarClass: 'border-[#C5A059]/45 bg-[#2A1E15]/95 text-[#FAF4E8]',
    toolbarDividerClass: 'border-[#E6CFA0]/18',
    spinePrefix: 'sepia',
    depthPrefix: 'sepia',
    useSpineShadow: true,
  },
  amoled: {
    key: 'amoled',
    label: 'أسود',
    ariaLabel: 'الوضع الليلي الأسود الكامل',
    themeColorMeta: '#000000',
    backdropClass: 'bg-[#000000]',
    sheetClass: 'border-white/14 text-[#E5E5E5]',
    paperClass: 'mushaf-paper-amoled',
    headerRibbonClass: 'mushaf-header-ribbon-amoled',
    headerColorClass: 'bg-[#090909] text-[#CFCFCF]',
    bannerClass: 'mushaf-header-ribbon-amoled bg-[#0C0C0C] text-[#E5E5E5]',
    bismillahColorClass: 'text-[#E0E0E0]',
    textColorClass: 'text-[#E5E5E5]',
    ayahNumberColorClass: 'text-[#9A9A9A]',
    bookmarkedAyahClass: 'bg-white/14',
    focusedAyahClass: 'bg-white/20',
    cornerBorderClass: 'border-white/20',
    footerClass: 'border-white/14 text-[#9E9E9E]',
    sideArrowClass: 'text-[#A3A3A3]',
    imgClass: 'mushaf-img-amoled',
    swatchBgClass: 'bg-[#000000]',
    swatchBorderClass: 'border-neutral-500',
    swatchAccentClass: 'bg-[#E5E5E5]',
    ringOffsetClass: 'ring-offset-[#141414]',
    diamondClass: 'bg-white/30',
    toolbarClass: 'border-white/20 bg-[#141414]/96 text-[#F0F0F0]',
    toolbarDividerClass: 'border-white/12',
    spinePrefix: 'emerald',
    depthPrefix: 'amoled',
    useSpineShadow: false,
  },
  light: {
    key: 'light',
    label: 'أبيض',
    ariaLabel: 'الوضع الأبيض النقي',
    themeColorMeta: '#F3F4F6',
    backdropClass: 'bg-[#F3F4F6]',
    sheetClass: 'border-[#CBD5E1] text-[#111827]',
    paperClass: 'mushaf-paper-light',
    headerRibbonClass: 'mushaf-header-ribbon-light',
    headerColorClass: 'bg-[#F8FAFC] text-[#1F2937]',
    bannerClass: 'mushaf-header-ribbon-light bg-[#F8FAFC] text-[#111827]',
    bismillahColorClass: 'text-[#111827]',
    textColorClass: 'text-[#111827]',
    ayahNumberColorClass: 'text-[#475569]',
    bookmarkedAyahClass: 'bg-[#E2E8F0]',
    focusedAyahClass: 'bg-[#DBEAFE]',
    cornerBorderClass: 'border-[#94A3B8]/80',
    footerClass: 'border-[#CBD5E1] text-[#374151]',
    sideArrowClass: 'text-[#374151]',
    imgClass: 'mushaf-img-light',
    swatchBgClass: 'bg-[#FFFFFF]',
    swatchBorderClass: 'border-slate-400',
    swatchAccentClass: 'bg-[#111827]',
    ringOffsetClass: 'ring-offset-[#111827]',
    diamondClass: 'bg-slate-400/80',
    toolbarClass: 'border-[#CBD5E1]/90 bg-[#111827]/95 text-white',
    toolbarDividerClass: 'border-white/14',
    spinePrefix: 'light',
    depthPrefix: 'light',
    useSpineShadow: true,
  },
};

const MUSHAF_THEME_ORDER: MushafTheme[] = [
  'classic',
  'emerald',
  'sepia',
  'amoled',
  'light',
];

function loadSavedMushafTheme(): MushafTheme {
  try {
    const saved = localStorage.getItem(MUSHAF_THEME_STORAGE_KEY);
    if (
      saved === 'classic' ||
      saved === 'emerald' ||
      saved === 'sepia' ||
      saved === 'amoled' ||
      saved === 'light'
    ) {
      return saved;
    }
    // Migrate legacy two-mode preference if present
    const legacy = localStorage.getItem('sakinah_mushaf_mode');
    if (legacy === 'sepia') return 'sepia';
    if (legacy === 'night') return 'amoled';
  } catch {
    // Ignore storage errors
  }
  return 'classic';
}

function normalizeArabicSearch(input: string): string {
  return input
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .trim()
    .toLowerCase();
}

function groupPageSegments(data: MushafPageData): PageSegment[] {
  const groups: PageSegment[] = [];
  data.ayahs.forEach((ayah) => {
    const last = groups[groups.length - 1];
    if (!last || last.surah.number !== ayah.surah.number) {
      groups.push({
        surah: ayah.surah,
        showBanner: ayah.numberInSurah === 1,
        showBismillah:
          ayah.numberInSurah === 1 &&
          ayah.surah.number !== 1 &&
          ayah.surah.number !== 9,
        ayahs: [ayah],
      });
    } else {
      last.ayahs.push(ayah);
    }
  });
  return groups;
}

/**
 * Dynamically estimates an optimal Mushaf font size so the full page fills the
 * reading canvas gracefully with minimal or zero vertical scrolling.
 */
function computeAutoFontSize(
  data: MushafPageData | null,
  viewportW: number,
  viewportH: number,
): number {
  if (!data || data.ayahs.length === 0) return 22;

  // Opening pages (Al-Fatihah & beginning of Al-Baqarah) are spacious
  if (data.pageNumber <= 2) {
    return Math.min(31, Math.max(22, Math.round(viewportH / 28)));
  }

  const totalChars = data.ayahs.reduce((sum, a) => sum + a.text.length + 6, 0);
  const segments = groupPageSegments(data);
  const bannerCount = segments.filter((s) => s.showBanner).length;
  const bismillahCount = segments.filter((s) => s.showBismillah).length;

  // Available content area inside book sheet
  const bookW = Math.min(viewportW - (viewportW >= 640 ? 110 : 38), 640);
  const headerFooterReserve = 128 + bannerCount * 58 + bismillahCount * 38;
  const availH = Math.max(300, viewportH - headerFooterReserve);
  const area = bookW * availH;

  // Empirical density model for Amiri Quranic script with tashkeel & line-height ~2.05
  // Arabic characters with diacritics average ~0.46em effective width (including spaces)
  const charsFactor = Math.max(220, totalChars);
  const rawSize = Math.sqrt(area / (charsFactor * 0.46 * 2.08));

  // Clamp within comfortable legible Arabic Mushaf range
  const minSize = viewportW < 420 ? 16 : 18;
  const maxSize = viewportW < 420 ? 25 : 30;
  return Math.round(Math.min(maxSize, Math.max(minSize, rawSize)));
}

function readCachedPage(page: number): MushafPageData | null {
  try {
    const cached = localStorage.getItem(`sakinah_mushaf_page_${page}`);
    if (cached) {
      const parsed = JSON.parse(cached) as MushafPageData;
      if (parsed && Array.isArray(parsed.ayahs) && parsed.ayahs.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Ignore cache read error
  }
  return null;
}

function getPrimaryMushafImageUrl(page: number): string {
  const padded = String(page).padStart(3, '0');
  return `https://android.quran.com/data/width_1260/page${padded}.png`;
}

function getBackupMushafImageUrl(page: number): string {
  const padded = String(page).padStart(3, '0');
  return `https://raw.githubusercontent.com/GovarJabbar/Quran-PNG/master/${padded}.png`;
}

export const MushafReader: React.FC<MushafReaderProps> = ({
  pageNumber,
  onChangePage,
  surahs,
  bookmark,
  onSaveBookmark,
  notes,
  onAddNote,
  onDeleteNote,
  activeKhatma,
  onCompleteKhatmaDay,
  openTafsirSignal,
  onExitToHub,
  onExitToKhatma,
  onExitToHome,
}) => {
  const [pageData, setPageData] = useState<MushafPageData | null>(() =>
    readCachedPage(pageNumber),
  );
  const [loading, setLoading] = useState(() => !readCachedPage(pageNumber));
  const [error, setError] = useState<string | null>(null);

  // 3D Page flip animation state
  const [flipSnapshot, setFlipSnapshot] = useState<FlipSnapshot | null>(null);
  const flipTimerRef = useRef<number | null>(null);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  // Viewport size for smart auto-fit font sizing
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 390,
    h: typeof window !== 'undefined' ? window.innerHeight : 844,
  }));

  useEffect(() => {
    const onResize = () => {
      setViewport({w: window.innerWidth, h: window.innerHeight});
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Reader reading theme preference (Emerald default, persisted in localStorage)
  const [mushafTheme, setMushafTheme] = useState<MushafTheme>(
    loadSavedMushafTheme,
  );
  const theme = MUSHAF_THEMES[mushafTheme];

  // Sync browser/iOS status bar theme-color while reading full-screen
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) return;
    const prevColor = meta.getAttribute('content') || '#0F3D2E';
    meta.setAttribute('content', theme.themeColorMeta);
    return () => {
      meta.setAttribute('content', prevColor);
    };
  }, [theme.themeColorMeta]);

  const [fontMode, setFontMode] = useState<'auto' | 'manual'>(() => {
    try {
      return localStorage.getItem('sakinah_mushaf_font_mode') === 'manual'
        ? 'manual'
        : 'auto';
    } catch {
      return 'auto';
    }
  });

  const [manualFontSize, setManualFontSize] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('sakinah_mushaf_font_size'));
      return saved >= 15 && saved <= 34 ? saved : 21;
    } catch {
      return 21;
    }
  });

  // High-resolution Madinah Mushaf PNG mode ('image') vs justified Uthmanic text ('text')
  const [viewMode, setViewMode] = useState<'image' | 'text'>(() => {
    try {
      const saved = localStorage.getItem('sakinah_mushaf_view_mode');
      return saved === 'text' ? 'text' : 'image';
    } catch {
      return 'image';
    }
  });

  const [imgSourceMap, setImgSourceMap] = useState<
    Record<number, 'primary' | 'backup' | 'failed'>
  >({});
  const [imgLoadedMap, setImgLoadedMap] = useState<Record<number, boolean>>({});

  // Hidden control bar — strictly hidden during reading, revealed by center tap
  const [controlsVisible, setControlsVisible] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Drawers / modals
  const [showIndexModal, setShowIndexModal] = useState(false);
  const [indexTab, setIndexTab] = useState<'surah' | 'juz' | 'page'>('surah');
  const [searchQuery, setSearchQuery] = useState('');
  const [jumpPageInput, setJumpPageInput] = useState(String(pageNumber));

  const [showTafsirDrawer, setShowTafsirDrawer] = useState(false);
  const [tafsirLoading, setTafsirLoading] = useState(false);
  const [tafsirError, setTafsirError] = useState<string | null>(null);
  const [tafsirMap, setTafsirMap] = useState<Record<number, string>>({});
  const [focusedAyah, setFocusedAyah] = useState<MushafAyah | null>(null);

  const [showNotesDrawer, setShowNotesDrawer] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');

  // Pointer / Touch swipe gesture refs
  const pointerStartX = useRef<number | null>(null);
  const pointerStartY = useRef<number | null>(null);
  const movedDuringSwipe = useRef(false);
  const contentScrollRef = useRef<HTMLDivElement | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2400);
  }, []);

  // Lock body scroll in full-screen reading mode
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
      if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
    };
  }, []);

  const fetchPage = useCallback(
    async (page: number, silent = false): Promise<MushafPageData | null> => {
      const cached = readCachedPage(page);
      if (cached) return cached;

      try {
        const res = await fetch(
          `https://api.alquran.cloud/v1/page/${page}/quran-uthmani`,
        );
        if (!res.ok) throw new Error('تعذر تحميل صفحة المصحف.');
        const json = await res.json();
        if (json.code !== 200 || !Array.isArray(json.data?.ayahs)) {
          throw new Error('بيانات الصفحة غير مكتملة.');
        }

        const rawAyahs = json.data.ayahs as MushafAyah[];
        const seenSurahs = new Set<string>();
        const surahNames: string[] = [];
        const cleanedAyahs: MushafAyah[] = rawAyahs.map((a) => {
          if (!seenSurahs.has(a.surah.name)) {
            seenSurahs.add(a.surah.name);
            surahNames.push(a.surah.name);
          }
          let text = a.text;
          if (
            a.numberInSurah === 1 &&
            a.surah.number !== 1 &&
            a.surah.number !== 9 &&
            text.startsWith(BISMILLAH)
          ) {
            text = text.slice(BISMILLAH.length).trim();
          }
          return {...a, text};
        });

        const structured: MushafPageData = {
          pageNumber: page,
          ayahs: cleanedAyahs,
          juzNumber: cleanedAyahs[0]?.juz || 1,
          surahNames,
        };

        try {
          localStorage.setItem(
            `sakinah_mushaf_page_${page}`,
            JSON.stringify(structured),
          );
        } catch {
          // Ignore quota exceeded
        }
        return structured;
      } catch (err) {
        if (!silent) throw err;
        return null;
      }
    },
    [],
  );

  // Load current page & silently prefetch both neighbors for instant 3D flips
  useEffect(() => {
    let active = true;
    const cached = readCachedPage(pageNumber);
    if (cached) {
      setPageData(cached);
      setLoading(false);
      setError(null);
    } else {
      setLoading(true);
      setError(null);
    }
    setJumpPageInput(String(pageNumber));
    setFocusedAyah(null);
    if (contentScrollRef.current) {
      contentScrollRef.current.scrollTop = 0;
    }

    fetchPage(pageNumber)
      .then((res) => {
        if (!active) return;
        if (res) {
          setPageData(res);
          if (pageNumber < TOTAL_MUSHAF_PAGES) {
            fetchPage(pageNumber + 1, true).catch(() => {});
          }
          if (pageNumber > 1) {
            fetchPage(pageNumber - 1, true).catch(() => {});
          }
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : 'تعذر الاتصال بخدمة المصحف.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [pageNumber, fetchPage]);

  // Open Tafsir drawer when requested from a Tadabbur Khatma card
  useEffect(() => {
    if (openTafsirSignal > 0) {
      setShowTafsirDrawer(true);
    }
  }, [openTafsirSignal]);

  // Fetch Tafsir Al-Muyassar when drawer opens
  useEffect(() => {
    if (!showTafsirDrawer) return;
    let active = true;
    setTafsirLoading(true);
    setTafsirError(null);

    const cacheKey = `sakinah_tafsir_page_${pageNumber}`;
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        setTafsirMap(JSON.parse(cached));
        setTafsirLoading(false);
        return;
      }
    } catch {
      // Ignore
    }

    fetch(`https://api.alquran.cloud/v1/page/${pageNumber}/ar.muyassar`)
      .then((r) => {
        if (!r.ok) throw new Error('تعذر جلب التفسير الميسر.');
        return r.json();
      })
      .then((json) => {
        if (!active) return;
        const map: Record<number, string> = {};
        if (Array.isArray(json?.data?.ayahs)) {
          json.data.ayahs.forEach((a: {number: number; text: string}) => {
            map[a.number] = a.text;
          });
        }
        setTafsirMap(map);
        try {
          localStorage.setItem(cacheKey, JSON.stringify(map));
        } catch {
          // Ignore
        }
      })
      .catch((err) => {
        if (active) {
          setTafsirError(
            err instanceof Error ? err.message : 'تعذر تحميل التفسير.',
          );
        }
      })
      .finally(() => {
        if (active) setTafsirLoading(false);
      });

    return () => {
      active = false;
    };
  }, [showTafsirDrawer, pageNumber]);

  const flipToPage = useCallback(
    (targetPage: number, direction: 'next' | 'prev') => {
      const safe = Math.min(TOTAL_MUSHAF_PAGES, Math.max(1, targetPage));
      if (safe === pageNumber) return;

      if (pageData) {
        setFlipSnapshot({
          pageNumber,
          data: pageData,
          direction,
        });
        if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
        flipTimerRef.current = window.setTimeout(() => {
          setFlipSnapshot(null);
        }, FLIP_DURATION_MS + 40);
      }

      onChangePage(safe);
    },
    [pageNumber, pageData, onChangePage],
  );

  const goToNextPage = useCallback(() => {
    if (pageNumber < TOTAL_MUSHAF_PAGES) {
      flipToPage(pageNumber + 1, 'next');
    }
  }, [pageNumber, flipToPage]);

  const goToPrevPage = useCallback(() => {
    if (pageNumber > 1) {
      flipToPage(pageNumber - 1, 'prev');
    }
  }, [pageNumber, flipToPage]);

  // Keyboard navigation & Escape handler
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'Escape') {
        if (showIndexModal) setShowIndexModal(false);
        else if (showTafsirDrawer) setShowTafsirDrawer(false);
        else if (showNotesDrawer) setShowNotesDrawer(false);
        else if (controlsVisible) setControlsVisible(false);
        else onExitToHub();
        return;
      }
      if (showIndexModal || showTafsirDrawer || showNotesDrawer) return;
      if (e.key === 'ArrowLeft') {
        goToNextPage();
      } else if (e.key === 'ArrowRight') {
        goToPrevPage();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    goToNextPage,
    goToPrevPage,
    showIndexModal,
    showTafsirDrawer,
    showNotesDrawer,
    controlsVisible,
    onExitToHub,
  ]);

  // Interactive swipe gesture with live 3D drag tilt
  const handleTouchStart = (e: React.TouchEvent) => {
    pointerStartX.current = e.touches[0].clientX;
    pointerStartY.current = e.touches[0].clientY;
    movedDuringSwipe.current = false;
    setIsDragging(false);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (pointerStartX.current === null || pointerStartY.current === null) return;
    const dx = e.touches[0].clientX - pointerStartX.current;
    const dy = e.touches[0].clientY - pointerStartY.current;
    if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      movedDuringSwipe.current = true;
      setIsDragging(true);
      setDragOffsetPx(Math.max(-130, Math.min(130, dx)));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (pointerStartX.current === null || pointerStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - pointerStartX.current;
    const dy = e.changedTouches[0].clientY - pointerStartY.current;
    pointerStartX.current = null;
    pointerStartY.current = null;
    setIsDragging(false);
    setDragOffsetPx(0);

    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      // Swipe left opens NEXT page, swipe right goes to PREVIOUS page
      if (dx < 0) {
        goToNextPage();
      } else {
        goToPrevPage();
      }
    }
  };

  // Edge / Center Tap handling on the Mushaf page
  const handlePageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (movedDuringSwipe.current) {
      movedDuringSwipe.current = false;
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;

    // Left 18% turns forward (Arabic RTL book), Right 18% turns back, Center toggles bar
    if (relX < 0.17) {
      goToNextPage();
    } else if (relX > 0.83) {
      goToPrevPage();
    } else {
      setControlsVisible((v) => !v);
    }
  };

  const handleSelectTheme = (nextTheme: MushafTheme) => {
    setMushafTheme(nextTheme);
    try {
      localStorage.setItem(MUSHAF_THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Ignore storage errors
    }
  };

  const adjustFontSize = (delta: number) => {
    const base = fontMode === 'auto' ? autoFontSize : manualFontSize;
    const next = Math.min(34, Math.max(15, base + delta));
    setFontMode('manual');
    setManualFontSize(next);
    try {
      localStorage.setItem('sakinah_mushaf_font_mode', 'manual');
      localStorage.setItem('sakinah_mushaf_font_size', String(next));
    } catch {
      // Ignore
    }
  };

  const toggleViewMode = () => {
    setViewMode((prev) => {
      const next = prev === 'image' ? 'text' : 'image';
      try {
        localStorage.setItem('sakinah_mushaf_view_mode', next);
      } catch {
        // Ignore
      }
      showToast(
        next === 'image'
          ? 'تم التبديل إلى صور مصحف المدينة عالية الدقة'
          : 'تم التبديل إلى النص العثماني المضبوط',
      );
      return next;
    });
  };

  // Preload adjacent Madinah Mushaf page images silently for zero-delay flipping
  useEffect(() => {
    if (viewMode !== 'image') return;
    [pageNumber + 1, pageNumber - 1, pageNumber + 2].forEach((p) => {
      if (p < 1 || p > TOTAL_MUSHAF_PAGES) return;
      const stage = imgSourceMap[p] ?? 'primary';
      if (stage === 'failed') return;
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        setImgLoadedMap((prev) => (prev[p] ? prev : {...prev, [p]: true}));
      };
      img.onerror = () => {
        setImgSourceMap((prev) => {
          const cur = prev[p] ?? 'primary';
          const next = cur === 'primary' ? 'backup' : 'failed';
          return {...prev, [p]: next};
        });
      };
      img.src =
        stage === 'backup'
          ? getBackupMushafImageUrl(p)
          : getPrimaryMushafImageUrl(p);
    });
  }, [pageNumber, viewMode, imgSourceMap]);

  const resetAutoFontSize = () => {
    setFontMode('auto');
    try {
      localStorage.setItem('sakinah_mushaf_font_mode', 'auto');
    } catch {
      // Ignore
    }
    showToast('تم تفعيل الضبط التلقائي لحجم الخط');
  };

  const handleBookmarkPage = () => {
    const firstAyah = focusedAyah || pageData?.ayahs?.[0] || null;
    if (firstAyah) {
      onSaveBookmark({
        surahNumber: firstAyah.surah.number,
        surahName: firstAyah.surah.name,
        ayahNumber: firstAyah.numberInSurah,
        pageNumber,
        ayahTextPreview: firstAyah.text.slice(0, 72),
        savedAt: new Date().toLocaleDateString('ar-EG'),
      });
      showToast(`تم حفظ العلامة المرجعية · صفحة ${toArabicDigits(pageNumber)}`);
      return;
    }
    let fallbackSurahNum = 1;
    for (let num = 1; num <= 114; num++) {
      if (
        SURAH_START_PAGES[num] !== undefined &&
        pageNumber >= SURAH_START_PAGES[num]
      ) {
        fallbackSurahNum = num;
      }
    }
    const fallbackMeta = surahs.find((s) => s.number === fallbackSurahNum);
    onSaveBookmark({
      surahNumber: fallbackSurahNum,
      surahName: fallbackMeta?.name || `صفحة ${toArabicDigits(pageNumber)}`,
      ayahNumber: 1,
      pageNumber,
      ayahTextPreview: '',
      savedAt: new Date().toLocaleDateString('ar-EG'),
    });
    showToast(`تم حفظ العلامة المرجعية · صفحة ${toArabicDigits(pageNumber)}`);
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    const text = noteDraft.trim();
    if (!text || !pageData) return;
    const targetAyah = focusedAyah || pageData.ayahs[0];
    onAddNote({
      id: `note_${Date.now()}`,
      pageNumber,
      surahName: targetAyah?.surah.name || pageData.surahNames[0] || '',
      ayahNumber: focusedAyah?.numberInSurah,
      text,
      updatedAt: new Date().toLocaleDateString('ar-EG'),
    });
    setNoteDraft('');
    showToast('تم حفظ ملاحظتك وتدبرك بنجاح');
  };

  const isCurrentPageBookmarked = bookmark?.pageNumber === pageNumber;
  const pageNotes = useMemo(
    () => notes.filter((n) => n.pageNumber === pageNumber),
    [notes, pageNumber],
  );

  // Active Khatma daily Wird range check
  const activeWirdRange = useMemo(() => {
    if (!activeKhatma || activeKhatma.completedDays >= activeKhatma.totalDays)
      return null;
    const activeDay = Math.min(activeKhatma.totalDays, activeKhatma.currentDay);
    return {
      day: activeDay,
      ...getWirdRangeForDay(
        activeKhatma.startPage,
        activeKhatma.totalDays,
        activeDay,
        activeKhatma.pagesPerDay,
      ),
    };
  }, [activeKhatma]);

  const isInsideWird =
    activeWirdRange &&
    pageNumber >= activeWirdRange.fromPage &&
    pageNumber <= activeWirdRange.toPage;
  const isLastWirdPage = activeWirdRange && pageNumber === activeWirdRange.toPage;

  // Filtered surahs for jump index modal
  const filteredSurahs = useMemo(() => {
    const q = normalizeArabicSearch(searchQuery);
    if (!q) return surahs;
    return surahs.filter(
      (s) =>
        normalizeArabicSearch(s.name).includes(q) ||
        s.englishName.toLowerCase().includes(q) ||
        String(s.number) === q,
    );
  }, [surahs, searchQuery]);

  const autoFontSize = useMemo(
    () => computeAutoFontSize(pageData, viewport.w, viewport.h),
    [pageData, viewport.w, viewport.h],
  );
  const activeFontSize = fontMode === 'auto' ? autoFontSize : manualFontSize;

  const handleJumpPageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(jumpPageInput);
    if (num >= 1 && num <= TOTAL_MUSHAF_PAGES) {
      const target = Math.round(num);
      flipToPage(target, target > pageNumber ? 'next' : 'prev');
      setShowIndexModal(false);
      setControlsVisible(false);
    }
  };

  // Reusable authentic Mushaf sheet renderer (used for active page AND 3D flipping snapshot)
  const renderPageSheet = (
    sheetPageNum: number,
    sheetData: MushafPageData | null,
    isSnapshot = false,
  ) => {
    const sheetIsOdd = sheetPageNum % 2 === 1;
    const sheetSegments = sheetData ? groupPageSegments(sheetData) : [];
    const sheetBookmarked = bookmark?.pageNumber === sheetPageNum;
    const sheetFontSize =
      fontMode === 'auto'
        ? computeAutoFontSize(sheetData, viewport.w, viewport.h)
        : manualFontSize;

    const spineClass = theme.useSpineShadow
      ? sheetIsOdd
        ? `mushaf-spine-right-${theme.spinePrefix}`
        : `mushaf-spine-left-${theme.spinePrefix}`
      : '';

    const depthClass = sheetIsOdd
      ? `mushaf-book-depth-${theme.depthPrefix}-odd`
      : `mushaf-book-depth-${theme.depthPrefix}-even`;

    const isClassic = mushafTheme === 'classic';

    return (
      <div
        className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[16px] border transition-colors duration-300 sm:rounded-[20px] ${
          isClassic ? 'p-2 sm:p-3.5' : 'px-4 py-3.5 sm:px-9 sm:py-5'
        } ${depthClass} ${theme.paperClass} ${theme.sheetClass}`}
      >
        {/* Inner Spine Binding Shadow (تجليد الكتاب) */}
        {theme.useSpineShadow && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 z-10 w-12 transition-opacity duration-300 sm:w-20 ${spineClass} ${
              sheetIsOdd ? 'right-0' : 'left-0'
            }`}
          />
        )}

        {/* Bookmark satin ribbon hanging from top edge */}
        {sheetBookmarked && (
          <div
            aria-label="صفحة محفوظة بعلامة مرجعية"
            className="pointer-events-none absolute left-7 top-0 z-30 h-7 w-3.5 rounded-b-[3px] bg-gradient-to-b from-[#B28735] to-[#D9BB7C] shadow-sm"
          />
        )}

        {/* Inner Frame Wrapper: Triple Emerald/Gold/Terracotta border for Classic Madinah Mushaf */}
        <div
          className={`relative flex h-full w-full flex-col justify-between overflow-hidden ${
            isClassic
              ? 'mushaf-frame-classic rounded-[10px] px-2.5 py-2.5 sm:rounded-[12px] sm:px-6 sm:py-4'
              : ''
          }`}
        >
          {/* Delicate Islamic geometric corner marks */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute z-10 border-r-2 border-t-2 transition-colors duration-300 ${
              isClassic ? 'right-1.5 top-1.5 h-3.5 w-3.5' : 'right-0.5 top-0.5 h-3 w-3'
            } ${theme.cornerBorderClass}`}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute z-10 border-l-2 border-t-2 transition-colors duration-300 ${
              isClassic ? 'left-1.5 top-1.5 h-3.5 w-3.5' : 'left-0.5 top-0.5 h-3 w-3'
            } ${theme.cornerBorderClass}`}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute z-10 border-b-2 border-r-2 transition-colors duration-300 ${
              isClassic ? 'bottom-1.5 right-1.5 h-3.5 w-3.5' : 'bottom-0.5 right-0.5 h-3 w-3'
            } ${theme.cornerBorderClass}`}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute z-10 border-b-2 border-l-2 transition-colors duration-300 ${
              isClassic ? 'bottom-1.5 left-1.5 h-3.5 w-3.5' : 'bottom-0.5 left-0.5 h-3 w-3'
            } ${theme.cornerBorderClass}`}
          />

          {/* Top Header: Decorative Islamic Bordered Ribbon with Surah Name (Right) & Juz (Left) */}
          <header
            className={`relative z-10 flex shrink-0 items-center justify-between px-3 py-1.5 text-xs transition-colors duration-300 sm:px-4 sm:py-2 sm:text-sm ${
              isClassic ? 'mx-1 mt-0.5 rounded-sm' : ''
            } ${theme.headerRibbonClass} ${theme.headerColorClass}`}
          >
            <span className="font-quran truncate text-[15px] font-bold sm:text-base">
              {sheetData ? sheetData.surahNames.join(' · ') : '...'}
            </span>
            <span
              aria-hidden="true"
              className={`mx-2 h-1.5 w-1.5 shrink-0 rotate-45 transition-colors duration-300 ${theme.diamondClass}`}
            />
            <span className="font-quran shrink-0 text-[15px] font-bold sm:text-base">
              {sheetData ? getJuzNameAr(sheetData.juzNumber) : ''}
            </span>
          </header>

        {/* Center Page Body: High-Res Madinah Mushaf Image OR Justified 15-Line Uthmanic Text */}
        {(() => {
          const imgStage = imgSourceMap[sheetPageNum] ?? 'primary';
          const useImage = viewMode === 'image' && imgStage !== 'failed';
          const imgUrl =
            imgStage === 'backup'
              ? getBackupMushafImageUrl(sheetPageNum)
              : getPrimaryMushafImageUrl(sheetPageNum);
          const isImgReady = Boolean(imgLoadedMap[sheetPageNum]);

          if (useImage) {
            return (
              <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center overflow-hidden py-1 sm:py-1.5">
                {!isImgReady && !isSnapshot && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 text-xs opacity-65">
                    <Loader2 className="h-6 w-6 animate-spin text-[#C5A059]" />
                    <span>جارٍ تحميل صفحة المصحف...</span>
                  </div>
                )}
                <img
                  src={imgUrl}
                  alt={`صفحة ${toArabicDigits(sheetPageNum)} من المصحف الشريف`}
                  draggable={false}
                  decoding="async"
                  onLoad={() =>
                    setImgLoadedMap((prev) =>
                      prev[sheetPageNum]
                        ? prev
                        : {...prev, [sheetPageNum]: true},
                    )
                  }
                  onError={() => {
                    setImgSourceMap((prev) => {
                      const cur = prev[sheetPageNum] ?? 'primary';
                      const next = cur === 'primary' ? 'backup' : 'failed';
                      return {...prev, [sheetPageNum]: next};
                    });
                  }}
                  className={`h-full max-h-full w-auto max-w-full object-contain transition-all duration-300 ${theme.imgClass} ${isImgReady || isSnapshot ? 'opacity-100' : 'opacity-0'}`}
                />
              </div>
            );
          }

          return (
            <div
              ref={!isSnapshot ? contentScrollRef : undefined}
              className="relative z-10 flex min-h-0 flex-1 flex-col justify-between overflow-y-auto px-1 py-2.5 sm:px-2 sm:py-3"
            >
              {!isSnapshot && loading ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-sm opacity-70">
                  <Loader2 className="h-6 w-6 animate-spin text-[#C5A059]" />
                  <span>جارٍ فتح الصفحة {toArabicDigits(sheetPageNum)}...</span>
                </div>
              ) : !isSnapshot && error ? (
                <div className="flex flex-1 flex-col items-center justify-center space-y-3 py-12 text-center">
                  <p className="text-sm">{error}</p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      fetchPage(sheetPageNum)
                        .then((d) => d && setPageData(d))
                        .catch(() => {});
                    }}
                    className="rounded-xl bg-[#0B3B2E] px-4 py-2 text-xs font-medium text-white dark:bg-[#C5A059] dark:text-[#071310]"
                  >
                    إعادة المحاولة
                  </button>
                </div>
              ) : (
                <div className="my-auto w-full space-y-3">
                  {sheetSegments.map((seg) => (
                    <div
                      key={`${sheetPageNum}-${seg.surah.number}-${seg.ayahs[0]?.number}`}
                      className="w-full"
                    >
                      {/* Ornamental Surah Banner (Classic Madinah emerald cartouche with side medallions) */}
                      {seg.showBanner &&
                        (isClassic ? (
                          <div className="relative mx-auto mb-3 flex w-full items-center justify-center">
                            <span
                              aria-hidden="true"
                              className="z-10 -ml-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-[#C59B27] bg-[#FBF5E6] shadow-xs"
                            >
                              <span className="h-3 w-3 rounded-full border border-[#B86B35] bg-[#1B4D3E]" />
                            </span>
                            <div
                              className={`relative flex-1 rounded-md px-4 py-1.5 text-center ring-1 ring-[#B86B35]/60 ring-inset transition-colors duration-300 ${theme.bannerClass}`}
                            >
                              <p className="font-quran text-lg font-bold tracking-wide text-[#F9E7B2] sm:text-xl">
                                {seg.surah.name}
                              </p>
                            </div>
                            <span
                              aria-hidden="true"
                              className="z-10 -mr-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-[#C59B27] bg-[#FBF5E6] shadow-xs"
                            >
                              <span className="h-3 w-3 rounded-full border border-[#B86B35] bg-[#1B4D3E]" />
                            </span>
                          </div>
                        ) : (
                          <div
                            className={`mx-auto mb-2.5 w-full rounded-lg px-4 py-1.5 text-center transition-colors duration-300 ${theme.bannerClass}`}
                          >
                            <p className="font-quran text-lg font-bold sm:text-xl">
                              {seg.surah.name}
                            </p>
                          </div>
                        ))}

                      {/* Bismillah */}
                      {seg.showBismillah && (
                        <p
                          className={`font-mushaf mb-2 text-center transition-colors duration-300 ${theme.bismillahColorClass}`}
                          style={{
                            fontSize: `${Math.max(17, sheetFontSize - 1)}px`,
                            lineHeight: 1.9,
                          }}
                        >
                          {BISMILLAH}
                        </p>
                      )}

                      {/* Justified Full-Width 15-Line Uthmanic Mushaf Script */}
                      <p
                        dir="rtl"
                        className={`font-mushaf w-full transition-colors duration-300 ${theme.textColorClass}`}
                        style={{
                          fontSize: `${sheetFontSize}px`,
                          lineHeight: sheetPageNum <= 2 ? 2.35 : 2.12,
                          textAlign: 'justify',
                          textAlignLast: 'center',
                          wordSpacing: '0.02em',
                        }}
                      >
                        {seg.ayahs.map((ayah) => {
                          const isBookmarkedAyah =
                            bookmark?.pageNumber === sheetPageNum &&
                            bookmark?.surahNumber === ayah.surah.number &&
                            bookmark?.ayahNumber === ayah.numberInSurah;
                          const isFocused =
                            !isSnapshot && focusedAyah?.number === ayah.number;
                          return (
                            <span
                              key={ayah.number}
                              onClick={
                                isSnapshot
                                  ? undefined
                                  : (e) => {
                                      e.stopPropagation();
                                      setFocusedAyah((prev) =>
                                        prev?.number === ayah.number
                                          ? null
                                          : ayah,
                                      );
                                      setControlsVisible((v) =>
                                        focusedAyah?.number === ayah.number
                                          ? !v
                                          : true,
                                      );
                                    }
                              }
                              className={`cursor-pointer rounded px-0.5 transition-colors ${
                                isFocused
                                  ? theme.focusedAyahClass
                                  : isBookmarkedAyah
                                    ? theme.bookmarkedAyahClass
                                    : 'hover:bg-[#C5A059]/10'
                              }`}
                            >
                              {ayah.text}{' '}
                              {isClassic ? (
                                <span
                                  className="mushaf-ayah-medallion tabular-nums"
                                  aria-label={`آية ${toArabicDigits(ayah.numberInSurah)}`}
                                >
                                  {toArabicDigits(ayah.numberInSurah)}
                                </span>
                              ) : (
                                <span
                                  className={`inline-block whitespace-nowrap text-[0.78em] transition-colors duration-300 ${theme.ayahNumberColorClass}`}
                                >
                                  ﴿{toArabicDigits(ayah.numberInSurah)}﴾
                                </span>
                              )}{' '}
                            </span>
                          );
                        })}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

          {/* Pure Centered Ornamental Page Number Footer */}
          <footer
            className={`relative z-10 flex shrink-0 items-center justify-center border-t pt-1.5 transition-colors duration-300 sm:pt-2 ${theme.footerClass}`}
          >
            {isClassic ? (
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="h-px w-8 bg-gradient-to-l from-[#B86B35] to-transparent"
                />
                <span className="font-quran inline-flex min-w-[42px] items-center justify-center rounded-sm border border-[#1B4D3E] bg-[#FBF5E6] px-2.5 py-0.5 text-sm font-bold tabular-nums text-[#1B4D3E] ring-1 ring-[#C59B27]/85 ring-offset-1 ring-offset-[#FBF5E6] sm:text-[15px]">
                  {toArabicDigits(sheetPageNum)}
                </span>
                <span
                  aria-hidden="true"
                  className="h-px w-8 bg-gradient-to-r from-[#B86B35] to-transparent"
                />
              </div>
            ) : (
              <span className="font-quran flex items-center gap-2 text-sm font-bold tabular-nums sm:text-[15px]">
                <span className="h-px w-5 bg-current opacity-35" aria-hidden="true" />
                <span>{toArabicDigits(sheetPageNum)}</span>
                <span className="h-px w-5 bg-current opacity-35" aria-hidden="true" />
              </span>
            )}
          </footer>
        </div>
      </div>
    );
  };

  // Subtle live 3D drag tilt transform while finger moves horizontally
  const liveDragRotateDeg = isDragging ? (dragOffsetPx / 130) * 14 : 0;
  const liveDragStyle: React.CSSProperties = isDragging
    ? {
        transform: `rotateY(${liveDragRotateDeg}deg) scale(0.992)`,
        transformOrigin: dragOffsetPx >= 0 ? 'right center' : 'left center',
        transition: 'none',
      }
    : {
        transform: 'rotateY(0deg) scale(1)',
        transition: 'transform 220ms cubic-bezier(0.22, 0.61, 0.36, 1)',
      };

  return (
    <div
      dir="rtl"
      className={`fixed inset-0 z-40 flex h-[100dvh] w-full flex-col items-center justify-center overflow-hidden pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] select-none transition-colors duration-300 ${theme.backdropClass}`}
    >
      {/* Subtle toast feedback */}
      {toast && (
        <div className="fixed left-1/2 top-[max(1rem,calc(env(safe-area-inset-top)+0.5rem))] z-[60] max-w-[90vw] -translate-x-1/2 truncate rounded-full border border-[#C5A059]/40 bg-[#0B3B2E] px-5 py-2 text-xs font-medium text-[#F3E6C9] shadow-lg dark:bg-[#C5A059] dark:text-[#071310]">
          {toast}
        </div>
      )}

      {/* Subtle Active Khatma complete button only on the last page of today's Wird */}
      {activeWirdRange && activeKhatma && isLastWirdPage && (
        <button
          type="button"
          onClick={() => {
            onCompleteKhatmaDay(activeKhatma.id);
            showToast('ما شاء الله! تم إتمام ورد اليوم والانتقال للورد التالي');
          }}
          className="fixed right-4 top-[max(0.75rem,calc(env(safe-area-inset-top)+0.25rem))] z-50 flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#C5A059]/50 bg-[#0B3B2E]/92 px-3.5 text-xs font-medium text-[#F3E6C9] shadow-md backdrop-blur-sm transition-transform hover:scale-105"
        >
          <Check className="h-3.5 w-3.5 text-[#D9BB7C]" />
          <span>إتمام ورد اليوم</span>
        </button>
      )}

      {/* Full-Height 3D Realistic Book Stage */}
      <div className="mushaf-stage-3d relative flex min-h-0 flex-1 w-full max-w-[780px] items-center justify-center px-2 py-1 sm:px-6 sm:py-2.5">
        {/* Whisper-quiet side navigation buttons on tablet/desktop */}
        <button
          type="button"
          onClick={goToPrevPage}
          disabled={pageNumber <= 1}
          aria-label="الصفحة السابقة"
          className={`hidden h-12 w-10 shrink-0 items-center justify-center rounded-full transition-all disabled:opacity-15 sm:flex sm:ml-3 ${
            controlsVisible ? 'opacity-90' : 'opacity-25 hover:opacity-85'
          } ${theme.sideArrowClass}`}
        >
          <ChevronRight className="h-6 w-6" />
        </button>

        {/* Active Book Page Wrapper with 3D Layers */}
        <div
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onClick={handlePageClick}
          className="relative h-full w-full max-w-[660px] flex-1"
          style={{transformStyle: 'preserve-3d'}}
        >
          {/* Current incoming page underneath */}
          <div
            key={`page-${pageNumber}`}
            style={liveDragStyle}
            className={`relative h-full w-full ${
              flipSnapshot ? 'mushaf-under-reveal' : ''
            }`}
          >
            {renderPageSheet(pageNumber, pageData, false)}

            {/* Dynamic shadow overlay while user drags with finger */}
            {isDragging && Math.abs(dragOffsetPx) > 8 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20 rounded-[18px] sm:rounded-[20px]"
                style={{
                  background:
                    dragOffsetPx > 0
                      ? `linear-gradient(to left, rgba(40,28,12,${Math.min(0.24, Math.abs(dragOffsetPx) / 500)}), transparent 55%)`
                      : `linear-gradient(to right, rgba(40,28,12,${Math.min(0.24, Math.abs(dragOffsetPx) / 500)}), transparent 55%)`,
                }}
              />
            )}
          </div>

          {/* 3D Flipping Outgoing Page Layer */}
          {flipSnapshot && (
            <div
              key={`flip-${flipSnapshot.pageNumber}-${flipSnapshot.direction}`}
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 z-30 ${
                flipSnapshot.direction === 'next'
                  ? 'mushaf-flip-next-out'
                  : 'mushaf-flip-prev-out'
              }`}
            >
              {renderPageSheet(
                flipSnapshot.pageNumber,
                flipSnapshot.data,
                true,
              )}

              {/* Moving crease shadow across the turning sheet */}
              <div
                className={`pointer-events-none absolute inset-0 rounded-[18px] sm:rounded-[20px] ${
                  flipSnapshot.direction === 'next'
                    ? 'mushaf-curl-shadow-next'
                    : 'mushaf-curl-shadow-prev'
                }`}
                style={{
                  background:
                    flipSnapshot.direction === 'next'
                      ? 'linear-gradient(to left, rgba(32,22,8,0.34), rgba(32,22,8,0.08) 45%, transparent 75%)'
                      : 'linear-gradient(to right, rgba(32,22,8,0.34), rgba(32,22,8,0.08) 45%, transparent 75%)',
                }}
              />
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={goToNextPage}
          disabled={pageNumber >= TOTAL_MUSHAF_PAGES}
          aria-label="الصفحة التالية"
          className={`hidden h-12 w-10 shrink-0 items-center justify-center rounded-full transition-all disabled:opacity-15 sm:flex sm:mr-3 ${
            controlsVisible ? 'opacity-90' : 'opacity-25 hover:opacity-85'
          } ${theme.sideArrowClass}`}
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
      </div>

      {/* Slim Centered Bottom Tap-to-Toggle Control Bar (Strictly Hidden Until Tapped) */}
      {controlsVisible && (
        <div
          dir="rtl"
          className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="toolbar"
            aria-label="أدوات المصحف"
            className={`mushaf-bar-enter pointer-events-auto w-full max-w-[92vw] rounded-2xl border px-2 py-2.5 shadow-2xl backdrop-blur-md transition-colors duration-300 sm:max-w-2xl sm:px-3 ${theme.toolbarClass}`}
          >
            {/* Current Page Info: Surah, Juz & Direct Page Jump (1–604) */}
            <div
              className={`mb-2 flex items-center justify-between gap-2 border-b px-1.5 pb-2 ${theme.toolbarDividerClass}`}
            >
              <div className="min-w-0">
                <p className="font-quran truncate text-sm font-bold leading-tight text-[#F3E6C9] sm:text-base">
                  {pageData ? pageData.surahNames.join(' · ') : `صفحة ${toArabicDigits(pageNumber)}`}
                </p>
                <p className="text-[11px] opacity-75">
                  {pageData
                    ? getJuzNameAr(pageData.juzNumber)
                    : 'مصحف المدينة المنورة'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setJumpPageInput(String(pageNumber));
                  setIndexTab('page');
                  setShowIndexModal(true);
                }}
                title="الانتقال المباشر إلى رقم صفحة"
                className="flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-xl border border-[#C5A059]/35 bg-white/10 px-2.5 text-xs font-semibold tabular-nums text-[#F3E6C9] transition-colors hover:bg-white/20"
              >
                <span>
                  ص {toArabicDigits(pageNumber)} / {toArabicDigits(TOTAL_MUSHAF_PAGES)}
                </span>
              </button>
            </div>

            {/* Circular Reading Theme Swatches Row */}
            <div
              className={`mb-2 flex items-center justify-between gap-2 border-b px-1 pb-2 sm:px-2 ${theme.toolbarDividerClass}`}
            >
              <span className="hidden whitespace-nowrap text-xs font-medium opacity-80 sm:inline">
                وضع القراءة
              </span>
              <div
                role="group"
                aria-label="أوضاع القراءة والألوان"
                className="flex w-full items-center justify-evenly gap-1.5 sm:w-auto sm:justify-end sm:gap-3"
              >
                {MUSHAF_THEME_ORDER.map((themeKey) => {
                  const opt = MUSHAF_THEMES[themeKey];
                  const isActive = mushafTheme === themeKey;
                  return (
                    <button
                      key={themeKey}
                      type="button"
                      onClick={() => handleSelectTheme(themeKey)}
                      aria-label={opt.ariaLabel}
                      aria-pressed={isActive}
                      title={opt.ariaLabel}
                      className="group flex flex-col items-center gap-1 focus-visible:outline-none"
                    >
                      <span
                        className={`relative flex h-8 w-8 items-center justify-center rounded-full border-2 transition-transform duration-200 sm:h-9 sm:w-9 ${opt.swatchBgClass} ${opt.swatchBorderClass} ${
                          isActive
                            ? `scale-110 ring-2 ring-[#D9BB7C] ring-offset-2 ${theme.ringOffsetClass}`
                            : 'hover:scale-105 opacity-90 hover:opacity-100'
                        }`}
                      >
                        {isActive ? (
                          <Check
                            className={`h-3.5 w-3.5 stroke-[2.6] ${
                              themeKey === 'light' ||
                              themeKey === 'sepia' ||
                              themeKey === 'classic'
                                ? 'text-[#1B4D3E]'
                                : 'text-[#F3E6C9]'
                            }`}
                          />
                        ) : (
                          <span
                            className={`h-2 w-2 rounded-full ${opt.swatchAccentClass}`}
                            aria-hidden="true"
                          />
                        )}
                      </span>
                      <span
                        className={`text-[10px] font-medium leading-none transition-opacity ${
                          isActive ? 'text-[#F3E6C9] opacity-100' : 'opacity-70'
                        }`}
                      >
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional selected ayah or active Khatma meta strip */}
            {(focusedAyah || (activeWirdRange && activeKhatma && isInsideWird)) && (
              <div className={`mb-1.5 flex items-center justify-between gap-2 border-b px-2 pb-1.5 text-[11px] text-[#F3E6C9] ${theme.toolbarDividerClass}`}>
                <span className="truncate">
                  {focusedAyah
                    ? `${focusedAyah.surah.name} · آية ${toArabicDigits(focusedAyah.numberInSurah)}`
                    : `${activeKhatma?.title} · ورد اليوم ${toArabicDigits(activeWirdRange?.day || 1)} (ص ${toArabicDigits(activeWirdRange?.fromPage || 1)}–${toArabicDigits(activeWirdRange?.toPage || 1)})`}
                </span>
                {focusedAyah ? (
                  <button
                    type="button"
                    onClick={() => setFocusedAyah(null)}
                    className="shrink-0 text-white/75 hover:text-white"
                  >
                    إلغاء
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onExitToKhatma}
                    className="shrink-0 text-[#D9BB7C] hover:underline"
                  >
                    الختمات
                  </button>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-evenly gap-1 sm:flex-nowrap sm:justify-between">
              {/* Exit / Return button back to Quran hub */}
              <button
                type="button"
                onClick={onExitToHub}
                title="العودة إلى قائمة المصحف"
                className="flex min-h-[38px] shrink-0 items-center justify-center gap-1 rounded-xl bg-white/10 px-2.5 text-[11px] font-medium text-[#F3E6C9] transition-colors hover:bg-white/20 sm:text-xs"
              >
                <ArrowRight className="h-3.5 w-3.5 text-[#D9BB7C]" />
                <span>عودة</span>
              </button>

            <button
              type="button"
              onClick={() => setShowIndexModal(true)}
              className="flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl px-2.5 text-[11px] font-medium transition-colors hover:bg-white/12 sm:text-xs"
            >
              <List className="h-4 w-4 text-[#D9BB7C]" />
              <span>السور</span>
            </button>

            <button
              type="button"
              onClick={handleBookmarkPage}
              className="flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl px-2.5 text-[11px] font-medium transition-colors hover:bg-white/12 sm:text-xs"
            >
              {isCurrentPageBookmarked ? (
                <BookmarkCheck className="h-4 w-4 text-[#D9BB7C]" />
              ) : (
                <Bookmark className="h-4 w-4 text-[#D9BB7C]" />
              )}
              <span>{isCurrentPageBookmarked ? 'محفوظة' : 'علامة'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowTafsirDrawer(true)}
              className="flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl px-2.5 text-[11px] font-medium transition-colors hover:bg-white/12 sm:text-xs"
            >
              <BookOpenText className="h-4 w-4 text-[#D9BB7C]" />
              <span>التفسير</span>
            </button>

            <button
              type="button"
              onClick={() => setShowNotesDrawer(true)}
              className="flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl px-2.5 text-[11px] font-medium transition-colors hover:bg-white/12 sm:text-xs"
            >
              <NotebookPen className="h-4 w-4 text-[#D9BB7C]" />
              <span>
                تدبرات{pageNotes.length > 0 ? ` (${toArabicDigits(pageNotes.length)})` : ''}
              </span>
            </button>

            {/* Toggle between high-res Madinah Mushaf images and justified Uthmanic text */}
            <button
              type="button"
              onClick={toggleViewMode}
              title={
                viewMode === 'image'
                  ? 'التبديل إلى النص العثماني المضبوط'
                  : 'التبديل إلى صور مصحف المدينة عالية الدقة'
              }
              className="flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl border border-[#C5A059]/25 bg-white/6 px-2.5 text-[11px] font-medium text-[#F3E6C9] transition-colors hover:bg-white/15 sm:text-xs"
            >
              {viewMode === 'image' ? (
                <>
                  <Type className="h-3.5 w-3.5 text-[#D9BB7C]" />
                  <span>نص تفاعلي</span>
                </>
              ) : (
                <>
                  <ImageIcon className="h-3.5 w-3.5 text-[#D9BB7C]" />
                  <span>صور {toArabicDigits(TOTAL_MUSHAF_PAGES)}</span>
                </>
              )}
            </button>

            {/* Font size control (only needed in justified Uthmanic text mode) */}
            {viewMode === 'text' && (
              <div className="flex shrink-0 items-center gap-0.5 border-r border-white/15 pr-1">
                <button
                  type="button"
                  onClick={() => adjustFontSize(-2)}
                  aria-label="تصغير الخط"
                  className="flex min-h-[36px] min-w-[30px] items-center justify-center rounded-lg hover:bg-white/12"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={resetAutoFontSize}
                  title="إعادة الضبط التلقائي لحجم الخط"
                  className={`min-h-[32px] whitespace-nowrap rounded-md px-1.5 text-[10px] font-medium transition-colors ${
                    fontMode === 'auto'
                      ? 'bg-[#C5A059]/25 text-[#F3E6C9]'
                      : 'text-white/75 hover:bg-white/10'
                  }`}
                >
                  {fontMode === 'auto' ? 'تلقائي' : toArabicDigits(activeFontSize)}
                </button>
                <button
                  type="button"
                  onClick={() => adjustFontSize(2)}
                  aria-label="تكبير الخط"
                  className="flex min-h-[36px] min-w-[30px] items-center justify-center rounded-lg hover:bg-white/12"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

          </div>
          </div>
        </div>
      )}

      {/* Search Surah / Juz / Page Modal */}
      {showIndexModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="فهرس المصحف الشريف"
          onClick={() => setShowIndexModal(false)}
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/55 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[84vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl sm:rounded-3xl dark:bg-[#0E211C]"
          >
            <div className="flex items-center justify-between border-b border-[#0F513E]/10 px-5 py-4 dark:border-[#C5A059]/15">
              <div className="flex items-center gap-3">
                <h3 className="text-base font-semibold text-[#0B3B2E] dark:text-[#EAF0EC]">
                  الانتقال السريع في المصحف
                </h3>
                {onExitToHome && (
                  <button
                    type="button"
                    onClick={onExitToHome}
                    className="rounded-lg bg-[#0B3B2E]/8 px-2.5 py-1 text-[11px] font-medium text-[#0B3B2E] hover:bg-[#0B3B2E]/15 dark:bg-[#C5A059]/15 dark:text-[#D9BB7C]"
                  >
                    الرئيسية
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowIndexModal(false)}
                aria-label="إغلاق"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-[#476058] hover:bg-[#F4F6F4] dark:text-[#9BB2A8] dark:hover:bg-[#142F28]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4 pb-2">
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#F4F6F4] p-1 dark:bg-[#071310]">
                {(
                  [
                    {key: 'surah', label: 'السور'},
                    {key: 'juz', label: 'الأجزاء'},
                    {key: 'page', label: 'رقم الصفحة'},
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setIndexTab(t.key)}
                    className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors ${
                      indexTab === t.key
                        ? 'bg-[#0B3B2E] text-white dark:bg-[#C5A059] dark:text-[#071310]'
                        : 'text-[#476058] dark:text-[#9BB2A8]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 pb-5">
              {indexTab === 'surah' && (
                <div className="space-y-3 pt-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7F77]" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="ابحث باسم السورة أو رقمها..."
                      className="min-h-[44px] w-full rounded-xl border border-[#0F513E]/15 bg-[#F4F6F4] pr-10 pl-4 text-sm text-[#11241E] placeholder:text-[#6B7F77] focus:border-[#C5A059] focus:outline-none dark:border-[#C5A059]/20 dark:bg-[#071310] dark:text-[#EAF0EC]"
                    />
                  </div>
                  <ul className="divide-y divide-[#0F513E]/8 dark:divide-[#C5A059]/10">
                    {filteredSurahs.map((s) => {
                      const targetPage = SURAH_START_PAGES[s.number] || 1;
                      return (
                        <li key={s.number}>
                          <button
                            type="button"
                            onClick={() => {
                              flipToPage(
                                targetPage,
                                targetPage > pageNumber ? 'next' : 'prev',
                              );
                              setShowIndexModal(false);
                              setControlsVisible(false);
                            }}
                            className="flex min-h-[52px] w-full items-center justify-between px-2 py-2 text-right transition-colors hover:bg-[#F4F6F4] dark:hover:bg-[#142F28]"
                          >
                            <div className="flex items-center gap-3">
                              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B3B2E]/[0.07] text-xs font-semibold tabular-nums text-[#0B3B2E] dark:bg-[#C5A059]/15 dark:text-[#D9BB7C]">
                                {toArabicDigits(s.number)}
                              </span>
                              <div>
                                <p className="font-quran text-lg font-bold text-[#0B3B2E] dark:text-[#F3E6C9]">
                                  {s.name}
                                </p>
                                <p className="text-[11px] text-[#6B7F77] dark:text-[#8CA39A]">
                                  {s.revelationType === 'Meccan'
                                    ? 'مكية'
                                    : 'مدنية'}{' '}
                                  · {toArabicDigits(s.numberOfAyahs)} آية
                                </p>
                              </div>
                            </div>
                            <span className="text-xs font-medium tabular-nums text-[#9A7835] dark:text-[#D9BB7C]">
                              ص {toArabicDigits(targetPage)}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {indexTab === 'juz' && (
                <ul className="grid grid-cols-2 gap-2 pt-3">
                  {JUZ_START_PAGES.map((j) => (
                    <li key={j.juz}>
                      <button
                        type="button"
                        onClick={() => {
                          flipToPage(
                            j.page,
                            j.page > pageNumber ? 'next' : 'prev',
                          );
                          setShowIndexModal(false);
                          setControlsVisible(false);
                        }}
                        className="flex min-h-[48px] w-full items-center justify-between rounded-xl border border-[#0F513E]/10 px-3 py-2 text-right hover:border-[#C5A059]/50 dark:border-[#C5A059]/15 dark:hover:bg-[#142F28]"
                      >
                        <span className="text-xs font-medium text-[#0B3B2E] dark:text-[#EAF0EC]">
                          {j.label}
                        </span>
                        <span className="text-[11px] tabular-nums text-[#9A7835] dark:text-[#D9BB7C]">
                          ص {toArabicDigits(j.page)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {indexTab === 'page' && (
                <form
                  onSubmit={handleJumpPageSubmit}
                  className="space-y-4 pt-5 text-center"
                >
                  <p className="text-xs text-[#556B63] dark:text-[#8CA39A]">
                    أدخل رقم الصفحة للانتقال المباشر (من ١ إلى ٦٠٤)
                  </p>
                  <input
                    type="number"
                    min={1}
                    max={TOTAL_MUSHAF_PAGES}
                    value={jumpPageInput}
                    onChange={(e) => setJumpPageInput(e.target.value)}
                    className="mx-auto block min-h-[52px] w-40 rounded-2xl border border-[#0F513E]/20 bg-[#F4F6F4] text-center text-xl font-semibold tabular-nums text-[#0B3B2E] focus:border-[#C5A059] focus:outline-none dark:border-[#C5A059]/25 dark:bg-[#071310] dark:text-[#F3E6C9]"
                  />
                  <button
                    type="submit"
                    className="min-h-[44px] rounded-xl bg-[#0B3B2E] px-8 text-sm font-medium text-white hover:bg-[#0F513E] dark:bg-[#C5A059] dark:text-[#071310]"
                  >
                    الانتقال للصفحة
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Live Tafsir Al-Muyassar Drawer */}
      {showTafsirDrawer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="التفسير الميسر"
          onClick={() => setShowTafsirDrawer(false)}
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/55 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl sm:rounded-3xl dark:bg-[#0E211C]"
          >
            <div className="flex items-center justify-between border-b border-[#0F513E]/10 px-5 py-4 dark:border-[#C5A059]/15">
              <div>
                <h3 className="text-base font-semibold text-[#0B3B2E] dark:text-[#EAF0EC]">
                  التفسير الميسر · صفحة {toArabicDigits(pageNumber)}
                </h3>
                <p className="text-xs text-[#6B7F77] dark:text-[#8CA39A]">
                  {focusedAyah
                    ? `${focusedAyah.surah.name} · آية ${toArabicDigits(focusedAyah.numberInSurah)}`
                    : pageData?.surahNames.join(' · ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTafsirDrawer(false)}
                aria-label="إغلاق التفسير"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-[#476058] hover:bg-[#F4F6F4] dark:text-[#9BB2A8] dark:hover:bg-[#142F28]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {tafsirLoading ? (
                <div className="flex flex-col items-center justify-center gap-3 py-12 text-sm text-[#556B63] dark:text-[#8CA39A]">
                  <Loader2 className="h-6 w-6 animate-spin text-[#C5A059]" />
                  <span>جارٍ تحميل التفسير الميسر...</span>
                </div>
              ) : tafsirError ? (
                <p className="py-8 text-center text-sm text-amber-700 dark:text-amber-300">
                  {tafsirError}
                </p>
              ) : (
                <div className="divide-y divide-[#0F513E]/10 dark:divide-[#C5A059]/12">
                  {(focusedAyah ? [focusedAyah] : pageData?.ayahs || []).map(
                    (a) => (
                      <div
                        key={a.number}
                        className="space-y-2 py-4 first:pt-1 last:pb-1"
                      >
                        <p className="font-quran text-lg leading-[2] text-[#0B3B2E] dark:text-[#F3E6C9]">
                          {a.text}{' '}
                          <span className="text-[0.8em] text-[#9A7835] dark:text-[#D9BB7C]">
                            ﴿{toArabicDigits(a.numberInSurah)}﴾
                          </span>
                        </p>
                        <p className="text-sm leading-relaxed text-[#3E554D] dark:text-[#C5D4CD]">
                          {tafsirMap[a.number] ||
                            'التفسير غير متاح لهذه الآية حالياً.'}
                        </p>
                      </div>
                    ),
                  )}
                  {focusedAyah && (
                    <div className="pt-4 text-center">
                      <button
                        type="button"
                        onClick={() => setFocusedAyah(null)}
                        className="text-xs font-medium text-[#9A7835] hover:underline dark:text-[#D9BB7C]"
                      >
                        عرض تفسير جميع آيات الصفحة
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Personal Reflections & Notes Drawer */}
      {showNotesDrawer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="الملاحظات والتدبرات الشخصية"
          onClick={() => setShowNotesDrawer(false)}
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/55 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl sm:rounded-3xl dark:bg-[#0E211C]"
          >
            <div className="flex items-center justify-between border-b border-[#0F513E]/10 px-5 py-4 dark:border-[#C5A059]/15">
              <div>
                <h3 className="text-base font-semibold text-[#0B3B2E] dark:text-[#EAF0EC]">
                  تدبرات وملاحظات صفحة {toArabicDigits(pageNumber)}
                </h3>
                <p className="text-xs text-[#6B7F77] dark:text-[#8CA39A]">
                  {focusedAyah
                    ? `${focusedAyah.surah.name} · آية ${toArabicDigits(focusedAyah.numberInSurah)}`
                    : 'تُحفظ ملاحظاتك داخل جهازك وتظهر في قسم الختمات'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNotesDrawer(false)}
                aria-label="إغلاق الملاحظات"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-[#476058] hover:bg-[#F4F6F4] dark:text-[#9BB2A8] dark:hover:bg-[#142F28]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              <form onSubmit={handleSaveNote} className="space-y-3">
                <textarea
                  rows={3}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="اكتب خاطرة إيمانية، معنى استوقفك، أو ملاحظة للحفظ..."
                  className="w-full resize-none rounded-2xl border border-[#0F513E]/15 bg-[#F4F6F4] p-3.5 text-sm leading-relaxed text-[#11241E] placeholder:text-[#6B7F77] focus:border-[#C5A059] focus:outline-none dark:border-[#C5A059]/20 dark:bg-[#071310] dark:text-[#EAF0EC]"
                />
                <button
                  type="submit"
                  disabled={!noteDraft.trim()}
                  className="min-h-[42px] w-full rounded-xl bg-[#0B3B2E] text-sm font-medium text-white transition-colors hover:bg-[#0F513E] disabled:opacity-45 dark:bg-[#C5A059] dark:text-[#071310]"
                >
                  حفظ التدبر
                </button>
              </form>

              {pageNotes.length > 0 && (
                <div className="space-y-2 border-t border-[#0F513E]/10 pt-4 dark:border-[#C5A059]/12">
                  <p className="text-xs font-medium text-[#556B63] dark:text-[#8CA39A]">
                    الملاحظات المحفوظة لهذه الصفحة:
                  </p>
                  <ul className="space-y-2.5">
                    {pageNotes.map((n) => (
                      <li
                        key={n.id}
                        className="flex items-start justify-between gap-3 rounded-2xl bg-[#FBF6EA] p-3.5 dark:bg-[#081713]"
                      >
                        <div className="space-y-1">
                          <p className="text-xs font-medium text-[#9A7835] dark:text-[#D9BB7C]">
                            {n.surahName}
                            {n.ayahNumber
                              ? ` · آية ${toArabicDigits(n.ayahNumber)}`
                              : ''}
                          </p>
                          <p className="text-sm leading-relaxed text-[#1F1A12] dark:text-[#E8EFEA]">
                            {n.text}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteNote(n.id)}
                          aria-label="حذف"
                          className="text-[#6B7F77] hover:text-red-700 dark:hover:text-red-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
