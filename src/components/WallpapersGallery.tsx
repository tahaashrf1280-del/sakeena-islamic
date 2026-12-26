import React, {useMemo, useState} from 'react';
import {
  Clock,
  Download,
  Heart,
  Image as ImageIcon,
  Loader2,
  X,
} from 'lucide-react';
import {
  EXTRA_WALLPAPER_BATCH,
  INITIAL_WALLPAPERS,
  WALLPAPER_CATEGORIES,
} from '../data/wallpapers';
import {WallpaperCategory, WallpaperItem} from '../types';
import {toArabicDigits} from '../utils/arabic';
import {downloadWallpaper} from '../utils/wallpaperDownload';

type FilterKey = 'all' | 'favorites' | WallpaperCategory;

interface WallpaperArtProps {
  item: WallpaperItem;
  size: 'card' | 'fullscreen';
  hasFailed?: boolean;
  onImageError?: () => void;
}

const WallpaperArt: React.FC<WallpaperArtProps> = ({
  item,
  size,
  hasFailed,
  onImageError,
}) => {
  const isFull = size === 'fullscreen';
  const [c1, c2, c3] = item.bgGradient || ['#0B3B2E', '#0F513E', '#071D17'];

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={
        !item.imageUrl || hasFailed
          ? {background: `linear-gradient(180deg, ${c1} 0%, ${c2} 50%, ${c3} 100%)`}
          : undefined
      }
    >
      {/* Background photograph (zero external hosts, all local generated assets) */}
      {item.imageUrl && !hasFailed && (
        <img
          src={item.imageUrl}
          alt={item.title}
          referrerPolicy="no-referrer"
          loading={isFull ? 'eager' : 'lazy'}
          onError={onImageError}
          className={`h-full w-full object-cover ${
            isFull ? '' : 'transition-transform duration-500 group-hover:scale-105'
          }`}
        />
      )}

      {/* Fallback subtle icon if a photo ever fails */}
      {item.imageUrl && hasFailed && !item.overlayText && (
        <div className="flex h-full w-full items-center justify-center opacity-50">
          <ImageIcon className="h-8 w-8 text-[#D9BB7C]" />
        </div>
      )}

      {/* Soft radial ambient light for gradient wallpapers */}
      {!item.imageUrl && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(217, 187, 124, 0.16) 0%, transparent 62%)',
          }}
        />
      )}

      {/* Scrim overlay for legibility on composed artworks */}
      {item.scrimOpacity && item.scrimOpacity > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{backgroundColor: `rgba(5, 16, 13, ${item.scrimOpacity})`}}
        />
      )}

      {/* Double geometric gold frame */}
      {item.hasGeometricFrame && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute ${
            isFull ? 'inset-6 sm:inset-8' : 'inset-2.5'
          } rounded-lg`}
          style={{
            border: `1px solid ${item.accentColor || '#C5A059'}`,
            opacity: 0.68,
            boxShadow: `inset 0 0 0 1px transparent`,
          }}
        >
          <div
            className="absolute inset-1 rounded-md"
            style={{
              border: `1px solid ${item.accentColor || '#C5A059'}`,
              opacity: 0.35,
            }}
          />
          {/* Corner accents */}
          <span
            className={`absolute -right-[1px] -top-[1px] border-r-2 border-t-2 ${
              isFull ? 'h-5 w-5' : 'h-2.5 w-2.5'
            }`}
            style={{borderColor: item.accentColor || '#C5A059'}}
          />
          <span
            className={`absolute -left-[1px] -top-[1px] border-l-2 border-t-2 ${
              isFull ? 'h-5 w-5' : 'h-2.5 w-2.5'
            }`}
            style={{borderColor: item.accentColor || '#C5A059'}}
          />
          <span
            className={`absolute -bottom-[1px] -right-[1px] border-b-2 border-r-2 ${
              isFull ? 'h-5 w-5' : 'h-2.5 w-2.5'
            }`}
            style={{borderColor: item.accentColor || '#C5A059'}}
          />
          <span
            className={`absolute -bottom-[1px] -left-[1px] border-b-2 border-l-2 ${
              isFull ? 'h-5 w-5' : 'h-2.5 w-2.5'
            }`}
            style={{borderColor: item.accentColor || '#C5A059'}}
          />
        </div>
      )}

      {/* Authentic Amiri Arabic verse / calligraphy overlay */}
      {item.overlayText && (
        <div
          className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center ${
            isFull ? 'px-12 sm:px-16' : 'px-4'
          }`}
        >
          <span
            aria-hidden="true"
            className={`mb-3 block h-[1px] ${isFull ? 'w-20' : 'w-8'}`}
            style={{backgroundColor: item.accentColor || '#D9BB7C', opacity: 0.7}}
          />
          <p
            dir="rtl"
            className={`font-quran font-bold leading-[1.9] ${
              item.overlayStyle === 'calligraphy'
                ? isFull
                  ? 'text-4xl sm:text-5xl'
                  : 'text-lg sm:text-xl'
                : isFull
                  ? 'text-2xl sm:text-3xl'
                  : 'text-sm sm:text-base'
            }`}
            style={{color: item.textColor || '#F6E8C6'}}
          >
            {item.overlayText}
          </p>
          {item.overlayRef && (
            <p
              className={`mt-2.5 font-sans font-medium ${
                isFull ? 'text-xs sm:text-sm' : 'text-[9px]'
              }`}
              style={{color: item.accentColor || '#D9BB7C'}}
            >
              {item.overlayRef}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export const WallpapersGallery: React.FC = () => {
  const [category, setCategory] = useState<FilterKey>('all');
  const [allItems, setAllItems] = useState<WallpaperItem[]>(INITIAL_WALLPAPERS);
  const [visibleCount, setVisibleCount] = useState<number>(12);
  const [extraLoaded, setExtraLoaded] = useState<boolean>(false);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);

  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('sakinah_favorite_wallpapers');
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [previewItem, setPreviewItem] = useState<WallpaperItem | null>(null);
  const [showLockOverlay, setShowLockOverlay] = useState<boolean>(false);
  const [downloading, setDownloading] = useState<boolean>(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2200);
  };

  const toggleFavorite = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setFavoriteIds((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [id, ...prev];
      try {
        localStorage.setItem('sakinah_favorite_wallpapers', JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      showToast(exists ? 'أُزيلت الخلفية من المفضلة' : 'أُضيفت الخلفية إلى المفضلة');
      return next;
    });
  };

  const filteredItems = useMemo(() => {
    if (category === 'all') return allItems;
    if (category === 'favorites') {
      return allItems.filter((item) => favoriteIds.includes(item.id));
    }
    return allItems.filter((item) => item.category === category);
  }, [allItems, category, favoriteIds]);

  const displayedItems = useMemo(
    () => (category === 'all' ? filteredItems.slice(0, visibleCount) : filteredItems),
    [filteredItems, category, visibleCount],
  );

  const hasMoreToLoad =
    category === 'all' && (visibleCount < allItems.length || !extraLoaded);

  const handleLoadMore = () => {
    setLoadingMore(true);
    window.setTimeout(() => {
      if (visibleCount + 9 <= allItems.length) {
        setVisibleCount((v) => v + 9);
      } else if (!extraLoaded) {
        setAllItems((prev) => [...prev, ...EXTRA_WALLPAPER_BATCH]);
        setExtraLoaded(true);
        setVisibleCount((v) => v + EXTRA_WALLPAPER_BATCH.length + 6);
      } else {
        setVisibleCount(allItems.length);
      }
      setLoadingMore(false);
    }, 240);
  };

  const handleDownload = async (item: WallpaperItem) => {
    setDownloading(true);
    try {
      await downloadWallpaper(item);
      showToast('تم بدء تحميل الخلفية بدقة عالية');
    } catch {
      showToast('تعذر تحميل الخلفية، حاول مجدداً');
    } finally {
      setDownloading(false);
    }
  };

  const nowTime = useMemo(() => {
    const now = new Date();
    return {
      time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
      date: new Intl.DateTimeFormat('ar-EG', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }).format(now),
    };
  }, []);

  return (
    <div className="space-y-5">
      {toast && (
        <div className="fixed left-1/2 top-20 z-[60] -translate-x-1/2 whitespace-nowrap rounded-full bg-[#0B3B2E] px-5 py-2 text-xs font-medium text-[#F3E6C9] shadow-lg dark:bg-[#C5A059] dark:text-[#071310]">
          {toast}
        </div>
      )}

      {/* Category Filter Chips (Horizontal scroll on narrow mobile) */}
      <div className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1">
        {WALLPAPER_CATEGORIES.map((cat) => {
          const isActive = category === cat.key;
          const count =
            cat.key === 'favorites' ? favoriteIds.length : undefined;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => setCategory(cat.key)}
              className={`flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059] ${
                isActive
                  ? 'border-[#0B3B2E] bg-[#0B3B2E] text-white dark:border-[#C5A059] dark:bg-[#C5A059] dark:text-[#071310]'
                  : 'border-[#0F513E]/12 bg-white text-[#354E45] hover:border-[#C5A059]/60 dark:border-[#C5A059]/18 dark:bg-[#0E211C] dark:text-[#C5D4CD]'
              }`}
            >
              {cat.key === 'favorites' && (
                <Heart
                  className="h-3.5 w-3.5"
                  fill={isActive || favoriteIds.length > 0 ? 'currentColor' : 'none'}
                />
              )}
              <span>{cat.label}</span>
              {typeof count === 'number' && count > 0 && (
                <span className="tabular-nums opacity-85">({toArabicDigits(count)})</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Subtle counter metadata */}
      <div className="flex items-center justify-between text-xs text-[#556B63] dark:text-[#8CA39A]">
        <span>
          عرض {toArabicDigits(displayedItems.length)} من أصل{' '}
          {toArabicDigits(filteredItems.length)} خلفية
        </span>
        <span className="hidden sm:inline">اضغط على أي خلفية للمعاينة بملء الشاشة</span>
      </div>

      {/* Empty Favorites State */}
      {category === 'favorites' && displayedItems.length === 0 ? (
        <div className="rounded-3xl border border-[#0F513E]/10 bg-white px-6 py-16 text-center dark:border-[#C5A059]/15 dark:bg-[#0E211C]">
          <Heart className="mx-auto h-8 w-8 text-[#C5A059]/70" />
          <p className="mt-3 text-sm font-medium text-[#0B3B2E] dark:text-[#EAF0EC]">
            قائمة المفضلة فارغة حالياً
          </p>
          <p className="mt-1 text-xs text-[#6B7F77] dark:text-[#8CA39A]">
            اضغط على أيقونة القلب لحفظ خلفياتك المفضلة هنا والرجوع إليها في أي وقت.
          </p>
          <button
            type="button"
            onClick={() => setCategory('all')}
            className="mt-4 rounded-xl bg-[#0B3B2E] px-5 py-2.5 text-xs font-medium text-white dark:bg-[#C5A059] dark:text-[#071310]"
          >
            استعراض جميع الخلفيات
          </button>
        </div>
      ) : (
        /* Responsive Wallpapers Grid */
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
          {displayedItems.map((wp) => {
            const isFav = favoriteIds.includes(wp.id);
            return (
              <div
                key={wp.id}
                onClick={() => {
                  setPreviewItem(wp);
                  setShowLockOverlay(false);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setPreviewItem(wp);
                    setShowLockOverlay(false);
                  }
                }}
                className="group relative aspect-[9/16] cursor-pointer overflow-hidden rounded-2xl border border-[#0F513E]/12 bg-[#0B3B2E] text-right transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059] dark:border-[#C5A059]/18"
              >
                <WallpaperArt
                  item={wp}
                  size="card"
                  hasFailed={failedImages[wp.id]}
                  onImageError={() =>
                    setFailedImages((prev) => ({...prev, [wp.id]: true}))
                  }
                />

                {/* Favorite Button */}
                <button
                  type="button"
                  onClick={(e) => toggleFavorite(wp.id, e)}
                  aria-label={isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                  className={`absolute left-2.5 top-2.5 z-10 flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-md transition-colors ${
                    isFav
                      ? 'bg-[#C5A059] text-[#071310]'
                      : 'bg-black/38 text-white hover:bg-black/60'
                  }`}
                >
                  <Heart className="h-4 w-4" fill={isFav ? 'currentColor' : 'none'} />
                </button>

                {/* Caption scrim */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-3 pt-10 text-white">
                  <p className="truncate text-xs font-semibold leading-snug">{wp.title}</p>
                  <p className="mt-0.5 truncate text-[10px] text-white/80">{wp.paletteLabel}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Load More Button */}
      {hasMoreToLoad && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={handleLoadMore}
            disabled={loadingMore}
            className="flex min-h-[46px] items-center gap-2 rounded-2xl border border-[#0F513E]/18 bg-white px-7 py-2.5 text-sm font-medium text-[#0B3B2E] transition-colors hover:border-[#C5A059] hover:bg-[#F4F6F4] disabled:opacity-60 dark:border-[#C5A059]/25 dark:bg-[#0E211C] dark:text-[#F3E6C9] dark:hover:bg-[#142F28]"
          >
            {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{loadingMore ? 'جارٍ التحميل...' : 'تحميل المزيد'}</span>
          </button>
        </div>
      )}

      {/* Full Screen Preview Modal */}
      {previewItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={previewItem.title}
          onClick={() => setPreviewItem(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex h-full w-full max-w-md flex-col overflow-hidden bg-black sm:h-[92vh] sm:rounded-[32px] sm:border sm:border-white/15 sm:shadow-2xl"
          >
            {/* Fullscreen Artwork */}
            <div className="relative h-full w-full flex-1">
              <WallpaperArt
                item={previewItem}
                size="fullscreen"
                hasFailed={failedImages[previewItem.id]}
              />

              {/* Optional simulated mobile lock-screen clock preview */}
              {showLockOverlay && (
                <div className="pointer-events-none absolute inset-x-0 top-16 flex flex-col items-center text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)]">
                  <p className="text-sm font-medium opacity-95">{nowTime.date}</p>
                  <p className="tabular-nums text-6xl font-light tracking-tight leading-none mt-1">
                    {nowTime.time}
                  </p>
                </div>
              )}

              {/* Top Controls Overlay */}
              <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between bg-gradient-to-b from-black/60 to-transparent p-4">
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  aria-label="إغلاق المعاينة"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md transition-colors hover:bg-black/70"
                >
                  <X className="h-5 w-5" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowLockOverlay((v) => !v)}
                  className={`flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium backdrop-blur-md transition-colors ${
                    showLockOverlay
                      ? 'bg-[#C5A059] text-[#071310]'
                      : 'bg-black/45 text-white hover:bg-black/70'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  <span>{showLockOverlay ? 'إخفاء الساعة' : 'تجربة شاشة القفل'}</span>
                </button>
              </div>

              {/* Bottom Action Bar */}
              <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/88 via-black/55 to-transparent p-5 pt-14 text-white">
                <div className="mb-4">
                  <p className="text-base font-semibold">{previewItem.title}</p>
                  <p className="text-xs text-white/80">{previewItem.subtitle}</p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={downloading}
                    onClick={() => handleDownload(previewItem)}
                    className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-[#C5A059] px-4 text-sm font-semibold text-[#071310] transition-colors hover:bg-[#D9BB7C] disabled:opacity-60"
                  >
                    {downloading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    <span>تحميل الخلفية</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleFavorite(previewItem.id)}
                    className={`flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border px-4 text-sm font-semibold backdrop-blur-md transition-colors ${
                      favoriteIds.includes(previewItem.id)
                        ? 'border-[#C5A059] bg-white/15 text-[#F3E6C9]'
                        : 'border-white/30 bg-white/10 text-white hover:bg-white/20'
                    }`}
                  >
                    <Heart
                      className="h-4 w-4"
                      fill={favoriteIds.includes(previewItem.id) ? '#C5A059' : 'none'}
                    />
                    <span>
                      {favoriteIds.includes(previewItem.id) ? 'في المفضلة' : 'إضافة للمفضلة'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
