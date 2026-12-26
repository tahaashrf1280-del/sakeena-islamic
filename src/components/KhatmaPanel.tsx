import React, {useState} from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  NotebookPen,
  Plus,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import {KhatmaItem, KhatmaType, ReflectionNote} from '../types';
import {getWirdRangeForDay, TOTAL_MUSHAF_PAGES} from '../data/mushaf';
import {toArabicDigits} from '../utils/arabic';

interface KhatmaPanelProps {
  khatmas: KhatmaItem[];
  notes: ReflectionNote[];
  onCreateKhatma: (k: KhatmaItem) => void;
  onCompleteDay: (id: string) => void;
  onUndoDay: (id: string) => void;
  onDeleteKhatma: (id: string) => void;
  onOpenPage: (pageNumber: number, options?: {openTafsir?: boolean; khatmaId?: string}) => void;
  onDeleteNote: (noteId: string) => void;
}

const READING_DURATIONS = [
  {days: 15, label: '١٥ يوماً'},
  {days: 30, label: '٣٠ يوماً (شهر)'},
  {days: 60, label: '٦٠ يوماً (شهرين)'},
];

const TADABBUR_PACES = [
  {pages: 1, label: 'صفحة واحدة يومياً'},
  {pages: 2, label: 'صفحتان يومياً'},
  {pages: 3, label: '٣ صفحات يومياً'},
];

export const KhatmaPanel: React.FC<KhatmaPanelProps> = ({
  khatmas,
  notes,
  onCreateKhatma,
  onCompleteDay,
  onUndoDay,
  onDeleteKhatma,
  onOpenPage,
  onDeleteNote,
}) => {
  const [showCreateForm, setShowCreateForm] = useState(khatmas.length === 0);
  const [khatmaType, setKhatmaType] = useState<KhatmaType>('reading');
  const [title, setTitle] = useState('');
  const [readingDays, setReadingDays] = useState<number>(30);
  const [customDays, setCustomDays] = useState<string>('');
  const [tadabburPages, setTadabburPages] = useState<number>(1);
  const [startPage, setStartPage] = useState<number>(1);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safeStart = Math.min(TOTAL_MUSHAF_PAGES, Math.max(1, Number(startPage) || 1));
    const remainingPages = Math.max(1, TOTAL_MUSHAF_PAGES - safeStart + 1);

    let totalDays = 30;
    let pagesPerDay: number | undefined;

    if (khatmaType === 'reading') {
      const parsedCustom = Number(customDays);
      totalDays =
        customDays.trim() && parsedCustom >= 1 && parsedCustom <= 365
          ? Math.round(parsedCustom)
          : readingDays;
    } else {
      pagesPerDay = tadabburPages;
      totalDays = Math.ceil(remainingPages / tadabburPages);
    }

    const defaultTitle =
      khatmaType === 'reading'
        ? `ختمة تلاوة (${toArabicDigits(totalDays)} يوماً)`
        : `ختمة تدبر وحفظ (${toArabicDigits(tadabburPages)} ${tadabburPages === 1 ? 'صفحة' : 'صفحات'}/يوم)`;

    const newKhatma: KhatmaItem = {
      id: `kh_${Date.now()}`,
      title: title.trim() || defaultTitle,
      type: khatmaType,
      totalDays,
      currentDay: 1,
      pagesPerDay,
      startPage: safeStart,
      completedDays: 0,
      createdAt: new Date().toLocaleDateString('ar-EG'),
    };

    onCreateKhatma(newKhatma);
    setTitle('');
    setCustomDays('');
    setShowCreateForm(false);
  };

  const previewRange = (() => {
    const safeStart = Math.min(TOTAL_MUSHAF_PAGES, Math.max(1, Number(startPage) || 1));
    if (khatmaType === 'reading') {
      const d =
        customDays.trim() && Number(customDays) >= 1
          ? Math.min(365, Math.round(Number(customDays)))
          : readingDays;
      const r = getWirdRangeForDay(safeStart, d, 1);
      return {
        label: `اليوم الأول: من صفحة ${toArabicDigits(r.fromPage)} إلى ${toArabicDigits(r.toPage)}`,
        count: r.toPage - r.fromPage + 1,
      };
    }
    const r = getWirdRangeForDay(safeStart, 1, 1, tadabburPages);
    const estDays = Math.ceil((TOTAL_MUSHAF_PAGES - safeStart + 1) / tadabburPages);
    return {
      label: `المدة المتوقعة: ${toArabicDigits(estDays)} يوماً · تبدأ من ص ${toArabicDigits(r.fromPage)} إلى ص ${toArabicDigits(r.toPage)}`,
      count: r.toPage - r.fromPage + 1,
    };
  })();

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#0B3B2E] dark:text-[#EAF0EC]">
            الختمات القرآنية والورد اليومي
          </h2>
          <p className="text-xs text-[#556B63] dark:text-[#8CA39A]">
            تُحفظ خططك وتدبراتك تلقائياً داخل جهازك لمتابعة إنجازك كل يوم
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          className="flex min-h-[42px] items-center gap-1.5 rounded-2xl bg-[#0B3B2E] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0F513E] dark:bg-[#C5A059] dark:text-[#071310] dark:hover:bg-[#D9BB7C]"
        >
          {showCreateForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          <span>{showCreateForm ? 'إغلاق النموذج' : 'ختمة جديدة'}</span>
        </button>
      </div>

      {/* Create New Khatma Form */}
      {showCreateForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-3xl border border-[#0F513E]/12 bg-white p-5 sm:p-6 dark:border-[#C5A059]/20 dark:bg-[#0E211C]"
        >
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setKhatmaType('reading')}
              className={`flex min-h-[56px] flex-col items-start justify-center rounded-2xl border px-4 py-3 text-right transition-colors ${
                khatmaType === 'reading'
                  ? 'border-[#0B3B2E] bg-[#0B3B2E]/[0.06] text-[#0B3B2E] dark:border-[#C5A059] dark:bg-[#C5A059]/15 dark:text-[#F3E6C9]'
                  : 'border-[#0F513E]/10 text-[#476058] hover:border-[#C5A059]/40 dark:border-[#C5A059]/12 dark:text-[#9BB2A8]'
              }`}
            >
              <span className="text-sm font-semibold">ختمة قراءة (تلاوة)</span>
              <span className="text-[11px] opacity-80">تقسيم المصحف حسب المدة</span>
            </button>
            <button
              type="button"
              onClick={() => setKhatmaType('tadabbur')}
              className={`flex min-h-[56px] flex-col items-start justify-center rounded-2xl border px-4 py-3 text-right transition-colors ${
                khatmaType === 'tadabbur'
                  ? 'border-[#0B3B2E] bg-[#0B3B2E]/[0.06] text-[#0B3B2E] dark:border-[#C5A059] dark:bg-[#C5A059]/15 dark:text-[#F3E6C9]'
                  : 'border-[#0F513E]/10 text-[#476058] hover:border-[#C5A059]/40 dark:border-[#C5A059]/12 dark:text-[#9BB2A8]'
              }`}
            >
              <span className="text-sm font-semibold">ختمة تدبر وحفظ</span>
              <span className="text-[11px] opacity-80">ورد صغير مع تفسير وملاحظات</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#476058] dark:text-[#9BB2A8]">
                اسم الختمة (اختياري)
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: ختمة رمضان، ورد الفجر..."
                className="min-h-[44px] w-full rounded-xl border border-[#0F513E]/15 bg-[#F4F6F4] px-3.5 text-sm text-[#11241E] placeholder:text-[#6B7F77] focus:border-[#C5A059] focus:outline-none dark:border-[#C5A059]/20 dark:bg-[#071310] dark:text-[#EAF0EC]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#476058] dark:text-[#9BB2A8]">
                صفحة البداية (١ إلى ٦٠٤)
              </label>
              <input
                type="number"
                min={1}
                max={604}
                value={startPage}
                onChange={(e) => setStartPage(Number(e.target.value))}
                className="min-h-[44px] w-full rounded-xl border border-[#0F513E]/15 bg-[#F4F6F4] px-3.5 text-sm tabular-nums text-[#11241E] focus:border-[#C5A059] focus:outline-none dark:border-[#C5A059]/20 dark:bg-[#071310] dark:text-[#EAF0EC]"
              />
            </div>
          </div>

          {khatmaType === 'reading' ? (
            <div className="space-y-3">
              <label className="block text-xs font-medium text-[#476058] dark:text-[#9BB2A8]">
                اختر مدة الختمة:
              </label>
              <div className="flex flex-wrap gap-2">
                {READING_DURATIONS.map((opt) => (
                  <button
                    key={opt.days}
                    type="button"
                    onClick={() => {
                      setReadingDays(opt.days);
                      setCustomDays('');
                    }}
                    className={`min-h-[40px] rounded-xl border px-4 text-xs font-medium transition-colors ${
                      readingDays === opt.days && !customDays
                        ? 'border-[#0B3B2E] bg-[#0B3B2E] text-white dark:border-[#C5A059] dark:bg-[#C5A059] dark:text-[#071310]'
                        : 'border-[#0F513E]/12 text-[#284239] hover:border-[#C5A059]/50 dark:border-[#C5A059]/18 dark:text-[#D7E2DC]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={customDays}
                  onChange={(e) => setCustomDays(e.target.value)}
                  placeholder="مدة مخصصة (أيام)"
                  className="min-h-[40px] w-40 rounded-xl border border-[#0F513E]/15 bg-[#F4F6F4] px-3 text-xs tabular-nums text-[#11241E] placeholder:text-[#6B7F77] focus:border-[#C5A059] focus:outline-none dark:border-[#C5A059]/20 dark:bg-[#071310] dark:text-[#EAF0EC]"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <label className="block text-xs font-medium text-[#476058] dark:text-[#9BB2A8]">
                حجم الورد اليومي للتدبر والحفظ:
              </label>
              <div className="flex flex-wrap gap-2">
                {TADABBUR_PACES.map((opt) => (
                  <button
                    key={opt.pages}
                    type="button"
                    onClick={() => setTadabburPages(opt.pages)}
                    className={`min-h-[40px] rounded-xl border px-4 text-xs font-medium transition-colors ${
                      tadabburPages === opt.pages
                        ? 'border-[#0B3B2E] bg-[#0B3B2E] text-white dark:border-[#C5A059] dark:bg-[#C5A059] dark:text-[#071310]'
                        : 'border-[#0F513E]/12 text-[#284239] hover:border-[#C5A059]/50 dark:border-[#C5A059]/18 dark:text-[#D7E2DC]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#0F513E]/10 pt-4 dark:border-[#C5A059]/12">
            <p className="text-xs text-[#556B63] dark:text-[#9BB2A8]">
              {previewRange.label} ({toArabicDigits(previewRange.count)}{' '}
              {previewRange.count === 1 ? 'صفحة' : previewRange.count === 2 ? 'صفحتان' : 'صفحات'}{' '}
              يومياً تقريباً)
            </p>
            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-[#0B3B2E] px-6 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0F513E] dark:bg-[#C5A059] dark:text-[#071310] dark:hover:bg-[#D9BB7C]"
            >
              بدء الختمة
            </button>
          </div>
        </form>
      )}

      {/* Active Khatmas List */}
      {khatmas.length === 0 && !showCreateForm ? (
        <div className="rounded-3xl border border-[#0F513E]/10 bg-white px-6 py-12 text-center dark:border-[#C5A059]/15 dark:bg-[#0E211C]">
          <Sparkles className="mx-auto h-7 w-7 text-[#C5A059]" />
          <p className="mt-3 text-sm font-medium text-[#0B3B2E] dark:text-[#EAF0EC]">
            لم تبدأ ختمة بعد — أنشئ ختمة قراءة أو تدبر لمتابعة وردك اليومي
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {khatmas.map((k) => {
            const isFinished = k.completedDays >= k.totalDays;
            const percent = Math.min(
              100,
              Math.round((k.completedDays / Math.max(1, k.totalDays)) * 100),
            );
            const activeDay = Math.min(k.totalDays, k.currentDay);
            const range = getWirdRangeForDay(
              k.startPage,
              k.totalDays,
              activeDay,
              k.pagesPerDay,
            );
            const pagesInWird = range.toPage - range.fromPage + 1;

            return (
              <article
                key={k.id}
                className="flex flex-col justify-between rounded-3xl border border-[#0F513E]/12 bg-white p-5 sm:p-6 dark:border-[#C5A059]/18 dark:bg-[#0E211C]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#9A7835] dark:text-[#D9BB7C]">
                        {k.type === 'reading' ? 'ختمة قراءة وتلاوة' : 'ختمة تدبر وحفظ'} ·{' '}
                        {k.createdAt}
                      </p>
                      <h3 className="mt-1 truncate text-base font-semibold text-[#0B3B2E] dark:text-[#EAF0EC]">
                        {k.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteKhatma(k.id)}
                      aria-label={`حذف ${k.title}`}
                      className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[#6B7F77] hover:bg-red-50 hover:text-red-700 dark:text-[#8CA39A] dark:hover:bg-red-950/30 dark:hover:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Progress bar */}
                  <div className="mt-5 space-y-2">
                    <div className="flex items-center justify-between text-xs text-[#476058] dark:text-[#9BB2A8]">
                      <span>
                        {isFinished
                          ? 'مكتملة بحمد الله'
                          : `اليوم ${toArabicDigits(activeDay)} من ${toArabicDigits(k.totalDays)}`}
                      </span>
                      <span className="tabular-nums font-semibold text-[#0B3B2E] dark:text-[#F3E6C9]">
                        {toArabicDigits(percent)}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#0B3B2E]/10 dark:bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-l from-[#D9BB7C] to-[#0F513E] transition-all duration-300 dark:to-[#C5A059]"
                        style={{width: `${percent}%`}}
                      />
                    </div>
                  </div>

                  {/* Current Wird Box */}
                  {isFinished ? (
                    <div className="mt-5 flex items-center gap-2.5 rounded-2xl bg-[#0F513E]/[0.07] px-4 py-3 text-sm font-medium text-[#0B3B2E] dark:bg-[#C5A059]/15 dark:text-[#F3E6C9]">
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-[#0F513E] dark:text-[#D9BB7C]" />
                      <span>مبارك لك إتمام هذه الختمة، تقبّل الله منك صالح الأعمال.</span>
                    </div>
                  ) : (
                    <div className="mt-5 rounded-2xl bg-[#FBF6EA] px-4 py-3.5 dark:bg-[#081713]">
                      <p className="text-[11px] font-medium text-[#8C6D32] dark:text-[#D9BB7C]">
                        ورد اليوم ({toArabicDigits(pagesInWird)}{' '}
                        {pagesInWird === 1
                          ? 'صفحة'
                          : pagesInWird === 2
                            ? 'صفحتان'
                            : 'صفحات'}
                        )
                      </p>
                      <p className="font-quran mt-1 text-xl font-bold text-[#0B3B2E] dark:text-[#F3E6C9]">
                        {range.fromPage === range.toPage
                          ? `صفحة ${toArabicDigits(range.fromPage)}`
                          : `من صفحة ${toArabicDigits(range.fromPage)} إلى صفحة ${toArabicDigits(range.toPage)}`}
                      </p>
                    </div>
                  )}
                </div>

                {/* Action buttons */}
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  {!isFinished && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenPage(range.fromPage, {
                            openTafsir: k.type === 'tadabbur',
                            khatmaId: k.id,
                          })
                        }
                        className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#0F513E]/20 px-3 text-xs font-semibold text-[#0B3B2E] transition-colors hover:bg-[#F4F6F4] dark:border-[#C5A059]/30 dark:text-[#F3E6C9] dark:hover:bg-[#142F28]"
                      >
                        <BookOpen className="h-4 w-4" />
                        <span>فتح ورد اليوم</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onCompleteDay(k.id)}
                        className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0B3B2E] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#0F513E] dark:bg-[#C5A059] dark:text-[#071310] dark:hover:bg-[#D9BB7C]"
                      >
                        <Check className="h-4 w-4" />
                        <span>إتمام ورد اليوم</span>
                      </button>
                    </>
                  )}
                  {k.completedDays > 0 && (
                    <button
                      type="button"
                      onClick={() => onUndoDay(k.id)}
                      title="التراجع عن آخر يوم"
                      aria-label="التراجع عن آخر يوم"
                      className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-[#0F513E]/12 text-[#556B63] hover:bg-[#F4F6F4] dark:border-[#C5A059]/18 dark:text-[#9BB2A8] dark:hover:bg-[#142F28]"
                    >
                      <Undo2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Personal Reflections & Notes Archive */}
      <section className="rounded-3xl border border-[#0F513E]/10 bg-white p-5 sm:p-6 dark:border-[#C5A059]/15 dark:bg-[#0E211C]">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <NotebookPen className="h-4 w-4 text-[#C5A059]" />
            <h3 className="text-sm font-semibold text-[#0B3B2E] dark:text-[#EAF0EC]">
              تدبراتي وملاحظاتي الشخصية
            </h3>
          </div>
          <span className="text-xs text-[#6B7F77] dark:text-[#8CA39A]">
            {toArabicDigits(notes.length)} ملاحظة
          </span>
        </div>

        {notes.length === 0 ? (
          <p className="py-4 text-center text-xs text-[#6B7F77] dark:text-[#8CA39A]">
            لا توجد ملاحظات بعد. يمكنك إضافة تدبراتك مباشرة من داخل المصحف عند قراءة أي صفحة أو آية.
          </p>
        ) : (
          <ul className="divide-y divide-[#0F513E]/8 dark:divide-[#C5A059]/12">
            {notes.map((note) => (
              <li key={note.id} className="flex items-start justify-between gap-4 py-3.5 first:pt-1 last:pb-1">
                <div className="min-w-0 space-y-1">
                  <button
                    type="button"
                    onClick={() => onOpenPage(note.pageNumber)}
                    className="text-xs font-semibold text-[#9A7835] hover:underline dark:text-[#D9BB7C]"
                  >
                    {note.surahName}
                    {note.ayahNumber ? ` · آية ${toArabicDigits(note.ayahNumber)}` : ''} · صفحة{' '}
                    {toArabicDigits(note.pageNumber)}
                  </button>
                  <p className="text-sm leading-relaxed text-[#284239] dark:text-[#D7E2DC]">
                    {note.text}
                  </p>
                  <p className="text-[11px] text-[#6B7F77] dark:text-[#7D958C]">
                    {note.updatedAt}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteNote(note.id)}
                  aria-label="حذف الملاحظة"
                  className="flex min-h-[34px] min-w-[34px] shrink-0 items-center justify-center rounded-lg text-[#6B7F77] hover:bg-red-50 hover:text-red-700 dark:text-[#8CA39A] dark:hover:bg-red-950/30 dark:hover:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
