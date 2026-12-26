import {useEffect, useState} from 'react';
import {AdhkarView} from './components/AdhkarView';
import {BottomNav} from './components/BottomNav';
import {HeaderBar} from './components/HeaderBar';
import {HomeView} from './components/HomeView';
import {IslamicAssistant} from './components/IslamicAssistant';
import {LibrarySubTab, LibraryView} from './components/LibraryView';
import {OfflineIndicator} from './components/OfflineIndicator';
import {QiblaView} from './components/QiblaView';
import {QuranView} from './components/QuranView';
import {CITIES} from './data/cities';
import {BookmarkItem, LocationState, TabKey} from './types';

const PAGE_TITLES: Record<TabKey, string> = {
  home: 'المواقيت والأذان',
  quran: 'المصحف الشريف',
  adhkar: 'الأذكار والتسبيح',
  qibla: 'بوصلة القبلة',
  library: 'المكتبة والويدجات',
};

const DEFAULT_LOCATION: LocationState = {
  nameAr: CITIES[0].nameAr,
  countryAr: CITIES[0].countryAr,
  latitude: CITIES[0].latitude,
  longitude: CITIES[0].longitude,
  method: CITIES[0].method,
  isAuto: false,
};

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [autoOpenBookmarkSignal, setAutoOpenBookmarkSignal] = useState(0);
  const [librarySubTab, setLibrarySubTab] = useState<LibrarySubTab>('tafsir');
  const [librarySubTabSignal, setLibrarySubTabSignal] = useState(0);
  const [isMushafFullscreen, setIsMushafFullscreen] = useState(false);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('sakinah_theme');
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  const [location, setLocation] = useState<LocationState>(() => {
    try {
      const saved = localStorage.getItem('sakinah_location');
      if (saved) {
        const parsed = JSON.parse(saved) as LocationState;
        if (typeof parsed.latitude === 'number' && typeof parsed.longitude === 'number') {
          return parsed;
        }
      }
    } catch {
      // Fallback to default
    }
    return DEFAULT_LOCATION;
  });

  const [bookmark, setBookmark] = useState<BookmarkItem | null>(() => {
    try {
      const saved = localStorage.getItem('sakinah_quran_bookmark');
      return saved ? (JSON.parse(saved) as BookmarkItem) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('sakinah_theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  const handleChangeLocation = (loc: LocationState) => {
    setLocation(loc);
    try {
      localStorage.setItem('sakinah_location', JSON.stringify(loc));
    } catch {
      // Ignore
    }
  };

  const handleSaveBookmark = (bm: BookmarkItem) => {
    setBookmark(bm);
    try {
      localStorage.setItem('sakinah_quran_bookmark', JSON.stringify(bm));
    } catch {
      // Ignore
    }
  };

  const handleTabChange = (tab: TabKey) => {
    setActiveTab(tab);
    if (tab !== 'quran') {
      setIsMushafFullscreen(false);
    }
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleResumeBookmark = () => {
    setActiveTab('quran');
    setAutoOpenBookmarkSignal((s) => s + 1);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleOpenWidgets = () => {
    setLibrarySubTab('widgets');
    setLibrarySubTabSignal((s) => s + 1);
    setActiveTab('library');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const hideAppChrome = activeTab === 'quran' && isMushafFullscreen;

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#F4F6F4] text-[#11241E] transition-colors duration-200 dark:bg-[#071310] dark:text-[#EAF0EC]"
    >
      {!hideAppChrome && (
        <HeaderBar
          isDark={isDark}
          onToggleTheme={() => setIsDark((prev) => !prev)}
          pageTitle={PAGE_TITLES[activeTab]}
        />
      )}

      <main
        className={
          hideAppChrome
            ? 'w-full'
            : 'main-below-header mx-auto w-full max-w-5xl px-4 pb-[calc(7rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:pb-32'
        }
      >
        {activeTab === 'home' && (
          <HomeView
            location={location}
            onChangeLocation={handleChangeLocation}
            bookmark={bookmark}
            onOpenTab={handleTabChange}
            onResumeBookmark={handleResumeBookmark}
            onOpenWidgets={handleOpenWidgets}
          />
        )}

        {activeTab === 'quran' && (
          <QuranView
            bookmark={bookmark}
            onSaveBookmark={handleSaveBookmark}
            autoOpenBookmarkSignal={autoOpenBookmarkSignal}
            onFullscreenChange={setIsMushafFullscreen}
            onExitToHome={() => handleTabChange('home')}
          />
        )}

        {activeTab === 'adhkar' && <AdhkarView />}

        {activeTab === 'qibla' && (
          <QiblaView
            location={location}
            onChangeLocation={handleChangeLocation}
          />
        )}

        {activeTab === 'library' && (
          <LibraryView
            initialSubTab={librarySubTab}
            initialSubTabSignal={librarySubTabSignal}
          />
        )}
      </main>

      {!hideAppChrome && (
        <>
          <OfflineIndicator />
          <BottomNav activeTab={activeTab} onChange={handleTabChange} />
          <IslamicAssistant />
        </>
      )}
    </div>
  );
}
