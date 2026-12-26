import React, {useEffect, useState} from 'react';
import {Loader2} from 'lucide-react';
import {FEATURED_TAFSIR, SEERAH_MILESTONES} from '../data/library';
import {toArabicDigits} from '../utils/arabic';
import {WallpapersGallery} from './WallpapersGallery';
import {WidgetsStudio} from './WidgetsStudio';

export type LibrarySubTab = 'tafsir' | 'seerah' | 'wallpapers' | 'widgets';

const QUICK_SURAHS = [
  {number: 1, name: 'سورة الفاتحة'},
  {number: 67, name: 'سورة الملك'},
  {number: 93, name: 'سورة الضحى'},
  {number: 94, name: 'سورة الشرح'},
  {number: 103, name: 'سورة العصر'},
  {number: 108, name: 'سورة الكوثر'},
  {number: 112, name: 'سورة الإخلاص'},
  {number: 113, name: 'سورة الفلق'},
  {number: 114, name: 'سورة الناس'},
];

interface LiveTafsirAyah {
  numberInSurah: number;
  quranText: string;
  tafsirText: string;
}

interface LibraryViewProps {
  initialSubTab?: LibrarySubTab;
  initialSubTabSignal?: number;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  initialSubTab,
  initialSubTabSignal = 0,
}) => {
  const [subTab, setSubTab] = useState<LibrarySubTab>(initialSubTab ?? 'tafsir');

  useEffect(() => {
    if (initialSubTabSignal > 0 && initialSubTab) {
      setSubTab(initialSubTab);
    }
  }, [initialSubTab, initialSubTabSignal]);

  // Live Tafsir Al-Muyassar fetcher state
  const [selectedSurahNum, setSelectedSurahNum] = useState<number | null>(null);
  const [liveTafsir, setLiveTafsir] = useState<LiveTafsirAyah[]>([]);
  const [tafsirLoading, setTafsirLoading] = useState(false);
  const [tafsirError, setTafsirError] = useState<string | null>(null);

  const loadFullTafsir = async (surahNumber: number) => {
    setSelectedSurahNum(surahNumber);
    setTafsirLoading(true);
    setTafsirError(null);
    try {
      const [quranRes, tafsirRes] = await Promise.all([
        fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/quran-uthmani`),
        fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/ar.muyassar`),
      ]);
      if (!quranRes.ok || !tafsirRes.ok) {
        throw new Error('تعذر جلب التفسير الميسر حالياً.');
      }
      const quranJson = await quranRes.json();
      const tafsirJson = await tafsirRes.json();
      const qAyahs = quranJson?.data?.ayahs || [];
      const tAyahs = tafsirJson?.data?.ayahs || [];

      const merged: LiveTafsirAyah[] = qAyahs.map(
        (q: {numberInSurah: number; text: string}, idx: number) => ({
          numberInSurah: q.numberInSurah,
          quranText: q.text,
          tafsirText: tAyahs[idx]?.text || '',
        }),
      );
      setLiveTafsir(merged);
    } catch (err) {
      setTafsirError(err instanceof Error ? err.message : 'حدث خطأ أثناء الاتصال.');
    } finally {
      setTafsirLoading(false);
    }
  };

  const selectedSurahLabel =
    QUICK_SURAHS.find((s) => s.number === selectedSurahNum)?.name || '';

  return (
    <div className="space-y-6">
      {/* Sub-tabs */}
      <div className="grid grid-cols-4 gap-1 rounded-2xl border border-[#0F513E]/10 bg-white p-1 dark:border-[#C5A059]/15 dark:bg-[#0E211C]">
        {(
          [
            {key: 'tafsir', shortLabel: 'التفسير', fullLabel: 'التفسير الميسر'},
            {key: 'seerah', shortLabel: 'السيرة', fullLabel: 'السيرة النبوية'},
            {key: 'wallpapers', shortLabel: 'الخلفيات', fullLabel: 'الخلفيات الإسلامية'},
            {key: 'widgets', shortLabel: 'الويدجات', fullLabel: 'استوديو الويدجات'},
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setSubTab(tab.key)}
            className={`min-h-[42px] shrink-0 whitespace-nowrap rounded-xl px-1.5 text-xs font-medium transition-colors sm:px-3 sm:text-sm ${
              subTab === tab.key
                ? 'bg-[#0B3B2E] text-white dark:bg-[#C5A059] dark:text-[#071310]'
                : 'text-[#476058] hover:text-[#0B3B2E] dark:text-[#9BB2A8] dark:hover:text-[#EAF0EC]'
            }`}
          >
            <span className="sm:hidden">{tab.shortLabel}</span>
            <span className="hidden sm:inline">{tab.fullLabel}</span>
          </button>
        ))}
      </div>

      {/* TAFSIR SECTION */}
      {subTab === 'tafsir' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#0F513E]/10 bg-white p-4 sm:p-5 dark:border-[#C5A059]/15 dark:bg-[#0E211C]">
            <p className="mb-3 text-xs font-medium text-[#556B63] dark:text-[#8CA39A]">
              اقرأ التفسير الميسر الكامل لأي سورة:
            </p>
            <div className="flex flex-wrap gap-2">
              {QUICK_SURAHS.map((s) => (
                <button
                  key={s.number}
                  type="button"
                  onClick={() => loadFullTafsir(s.number)}
                  className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                    selectedSurahNum === s.number
                      ? 'border-[#0B3B2E] bg-[#0B3B2E] text-white dark:border-[#C5A059] dark:bg-[#C5A059] dark:text-[#071310]'
                      : 'border-[#0F513E]/12 bg-[#F4F6F4] text-[#0B3B2E] hover:border-[#C5A059]/50 dark:border-[#C5A059]/18 dark:bg-[#071310] dark:text-[#D7E2DC]'
                  }`}
                >
                  {s.name}
                </button>
              ))}
              {selectedSurahNum !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSurahNum(null);
                    setLiveTafsir([]);
                  }}
                  className="min-h-[38px] rounded-xl px-3 text-xs font-medium text-[#9A7835] hover:underline dark:text-[#D9BB7C]"
                >
                  عرض المختارات
                </button>
              )}
            </div>
          </div>

          {selectedSurahNum !== null ? (
            <div className="rounded-3xl border border-[#0F513E]/10 bg-white p-5 sm:p-7 dark:border-[#C5A059]/15 dark:bg-[#0E211C]">
              <h3 className="font-quran mb-5 text-2xl font-bold text-[#0B3B2E] dark:text-[#F3E6C9]">
                التفسير الميسر · {selectedSurahLabel}
              </h3>

              {tafsirLoading ? (
                <div className="flex flex-col items-center justify-center gap-3 py-12 text-sm text-[#556B63] dark:text-[#8CA39A]">
                  <Loader2 className="h-6 w-6 animate-spin text-[#0F513E] dark:text-[#D9BB7C]" />
                  <span>جارٍ تحميل التفسير الميسر...</span>
                </div>
              ) : tafsirError ? (
                <p className="py-8 text-center text-sm text-amber-800 dark:text-amber-300">
                  {tafsirError}
                </p>
              ) : (
                <div className="divide-y divide-[#0F513E]/10 dark:divide-[#C5A059]/12">
                  {liveTafsir.map((row) => (
                    <div key={row.numberInSurah} className="space-y-2.5 py-5 first:pt-1 last:pb-1">
                      <p className="font-quran text-xl leading-[2.1] text-[#0B3B2E] dark:text-[#F3E6C9]">
                        {row.quranText}{' '}
                        <span className="text-[0.8em] text-[#9A7835] dark:text-[#D9BB7C]">
                          ﴿{toArabicDigits(row.numberInSurah)}﴾
                        </span>
                      </p>
                      <p className="text-sm leading-relaxed text-[#3E554D] dark:text-[#C5D4CD]">
                        {row.tafsirText}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {FEATURED_TAFSIR.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col justify-between rounded-3xl border border-[#0F513E]/10 bg-white p-6 dark:border-[#C5A059]/15 dark:bg-[#0E211C]"
                >
                  <div>
                    <div className="mb-3 flex items-center justify-between text-xs text-[#6B7F77] dark:text-[#8CA39A]">
                      <span className="font-medium text-[#9A7835] dark:text-[#D9BB7C]">
                        {item.surahName}
                      </span>
                      <span>{item.ayahLabel}</span>
                    </div>
                    <p className="font-quran text-xl leading-[2.1] text-[#0B3B2E] dark:text-[#F3E6C9]">
                      ﴿ {item.ayahText} ﴾
                    </p>
                    <p className="mt-4 text-sm leading-relaxed text-[#3E554D] dark:text-[#C5D4CD]">
                      {item.tafsirText}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SEERAH SECTION */}
      {subTab === 'seerah' && (
        <div className="rounded-3xl border border-[#0F513E]/10 bg-white p-6 sm:p-8 dark:border-[#C5A059]/15 dark:bg-[#0E211C]">
          <div className="mb-8 space-y-1">
            <h2 className="font-quran text-2xl font-bold text-[#0B3B2E] dark:text-[#F3E6C9]">
              محطات من السيرة النبوية العطرة
            </h2>
            <p className="text-sm text-[#556B63] dark:text-[#8CA39A]">
              قراءة موجزة لأبرز أحداث حياة النبي ﷺ والدروس المستفادة منها
            </p>
          </div>

          <ol className="divide-y divide-[#0F513E]/10 dark:divide-[#C5A059]/12">
            {SEERAH_MILESTONES.map((step, index) => (
              <li
                key={step.id}
                className="grid grid-cols-1 gap-3 py-6 first:pt-1 last:pb-1 sm:grid-cols-12 sm:gap-6"
              >
                <div className="sm:col-span-3">
                  <div className="text-xs font-medium tabular-nums text-[#9A7835] dark:text-[#D9BB7C]">
                    {String(index + 1).padStart(2, '0')} · {step.yearLabel}
                  </div>
                  <div className="mt-0.5 text-xs text-[#6B7F77] dark:text-[#8CA39A]">
                    {step.period}
                  </div>
                </div>
                <div className="space-y-2 sm:col-span-9">
                  <h3 className="text-base font-semibold text-[#0B3B2E] dark:text-[#EAF0EC]">
                    {step.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#3E554D] dark:text-[#C5D4CD]">
                    {step.summary}
                  </p>
                  <p className="pt-1 text-xs font-medium text-[#0F513E] dark:text-[#D9BB7C]">
                    فائدة: {step.keyLesson}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* UPGRADED WALLPAPERS GALLERY */}
      {subTab === 'wallpapers' && <WallpapersGallery />}

      {/* WIDGETS STUDIO */}
      {subTab === 'widgets' && <WidgetsStudio />}
    </div>
  );
};
