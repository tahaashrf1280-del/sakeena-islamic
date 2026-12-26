import React, {useEffect, useState} from 'react';
import {TOTAL_MUSHAF_PAGES} from '../data/mushaf';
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

type QuranSubTab = 'mushaf' | 'khatma';

export const QuranView: React.FC<QuranViewProps> = ({
  bookmark,
  onSaveBookmark,
  autoOpenBookmarkSignal,
  onFullscreenChange,
  onExitToHome,
}) => {
  const [subTab, setSubTab] = useState<QuranSubTab>('mushaf');
  const [surahs, setSurahs] = useState<SurahMeta[]>([]);

  useEffect(() => {
    onFullscreenChange?.(subTab === 'mushaf');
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
    return bookmark?.pageNumber && bookmark.pageNumber >= 1 ? bookmark.pageNumber : 1;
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
      .catch(() => {});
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
      setSubTab('mushaf');
      handleChangePage(bookmark.pageNumber);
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

  const activeKhatmaCount = khatmas.filter((k) => k.completedDays < k.totalDays).length;

  if (subTab === 'mushaf') {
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
        onExitToKhatma={() => setSubTab('khatma')}
        onExitToHome={onExitToHome}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Compact segmented switcher between realistic Mushaf & Khatma tracker */}
      <div className="mx-auto grid max-w-md grid-cols-2 gap-1 rounded-2xl border border-[#0F513E]/10 bg-white p-1 dark:border-[#C5A059]/15 dark:bg-[#0E211C]">
        <button
          type="button"
          onClick={() => setSubTab('mushaf')}
          className="min-h-[40px] whitespace-nowrap rounded-xl text-xs font-semibold text-[#476058] transition-colors hover:text-[#0B3B2E] sm:text-sm dark:text-[#9BB2A8] dark:hover:text-[#EAF0EC]"
        >
          المصحف الشريف
        </button>

        <button
          type="button"
          onClick={() => setSubTab('khatma')}
          className="min-h-[40px] whitespace-nowrap rounded-xl bg-[#0B3B2E] text-xs font-semibold text-white transition-colors sm:text-sm dark:bg-[#C5A059] dark:text-[#071310]"
        >
          الختمات{activeKhatmaCount > 0 ? ` (${toArabicDigits(activeKhatmaCount)})` : ''}
        </button>
      </div>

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
            setSubTab('mushaf');
            if (opts?.openTafsir) {
              setOpenTafsirSignal((s) => s + 1);
            }
          }}
        />
    </div>
  );
};
