import React, {useMemo, useState} from 'react';
import {Check, RotateCcw} from 'lucide-react';
import {ADHKAR_LIST, TASBEEH_PHRASES} from '../data/adhkar';
import {AdhkarCategory} from '../types';
import {toArabicDigits} from '../utils/arabic';

type SubTab = AdhkarCategory | 'tasbeeh';

const SUB_TABS: {key: SubTab; label: string}[] = [
  {key: 'morning', label: 'الصباح'},
  {key: 'evening', label: 'المساء'},
  {key: 'sleep', label: 'النوم'},
  {key: 'tasbeeh', label: 'المسبحة'},
];

const TARGET_OPTIONS = [33, 99, 100, 0] as const; // 0 = open count

export const AdhkarView: React.FC = () => {
  const [subTab, setSubTab] = useState<SubTab>('morning');
  const [counts, setCounts] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    ADHKAR_LIST.forEach((d) => {
      init[d.id] = d.count;
    });
    return init;
  });
  const [hideCompleted, setHideCompleted] = useState(false);

  // Tasbeeh state
  const [selectedPhraseId, setSelectedPhraseId] = useState<string>(TASBEEH_PHRASES[0].id);
  const [targetCount, setTargetCount] = useState<number>(33);
  const [tasbeehCount, setTasbeehCount] = useState<number>(0);
  const [tasbeehCycles, setTasbeehCycles] = useState<number>(0);
  const [totalLifetime, setTotalLifetime] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('sakinah_tasbeeh_total')) || 0;
    } catch {
      return 0;
    }
  });
  const [pulseActive, setPulseActive] = useState(false);

  const activeCategoryItems = useMemo(() => {
    if (subTab === 'tasbeeh') return [];
    return ADHKAR_LIST.filter((d) => d.category === subTab);
  }, [subTab]);

  const completedInCategory = useMemo(
    () => activeCategoryItems.filter((d) => (counts[d.id] ?? d.count) === 0).length,
    [activeCategoryItems, counts],
  );

  const visibleItems = useMemo(() => {
    if (!hideCompleted) return activeCategoryItems;
    return activeCategoryItems.filter((d) => (counts[d.id] ?? d.count) > 0);
  }, [activeCategoryItems, counts, hideCompleted]);

  const handleTapDhikr = (id: string) => {
    setCounts((prev) => {
      const current = prev[id] ?? 0;
      if (current <= 0) return prev;
      try {
        navigator.vibrate?.(12);
      } catch {
        // Ignore on unsupported browsers
      }
      return {...prev, [id]: current - 1};
    });
  };

  const resetCategory = () => {
    setCounts((prev) => {
      const next = {...prev};
      activeCategoryItems.forEach((d) => {
        next[d.id] = d.count;
      });
      return next;
    });
  };

  const handleTasbeehTap = () => {
    try {
      navigator.vibrate?.(16);
    } catch {
      // Ignore
    }
    setPulseActive(true);
    window.setTimeout(() => setPulseActive(false), 140);

    setTotalLifetime((prev) => {
      const next = prev + 1;
      try {
        localStorage.setItem('sakinah_tasbeeh_total', String(next));
      } catch {
        // Ignore
      }
      return next;
    });

    setTasbeehCount((prev) => {
      const next = prev + 1;
      if (targetCount > 0 && next >= targetCount) {
        setTasbeehCycles((c) => c + 1);
        try {
          navigator.vibrate?.([25, 40, 25]);
        } catch {
          // Ignore
        }
        return 0;
      }
      return next;
    });
  };

  const resetTasbeeh = () => {
    setTasbeehCount(0);
    setTasbeehCycles(0);
  };

  const activePhrase =
    TASBEEH_PHRASES.find((p) => p.id === selectedPhraseId) || TASBEEH_PHRASES[0];

  const circleRadius = 96;
  const circleCircumference = 2 * Math.PI * circleRadius;
  const tasbeehProgress =
    targetCount > 0 ? Math.min(1, tasbeehCount / targetCount) : 0;
  const dashOffset = circleCircumference * (1 - tasbeehProgress);

  const categoryProgressPercent =
    activeCategoryItems.length > 0
      ? (completedInCategory / activeCategoryItems.length) * 100
      : 0;

  return (
    <div className="space-y-6">
      {/* Sub-navigation segmented bar */}
      <div className="grid grid-cols-4 gap-1 rounded-2xl border border-[#0F513E]/10 bg-white p-1 dark:border-[#C5A059]/15 dark:bg-[#0E211C]">
        {SUB_TABS.map((t) => {
          const isActive = subTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setSubTab(t.key)}
              className={`min-h-[42px] whitespace-nowrap rounded-xl text-xs font-medium transition-colors sm:text-sm ${
                isActive
                  ? 'bg-[#0B3B2E] text-white dark:bg-[#C5A059] dark:text-[#071310]'
                  : 'text-[#476058] hover:text-[#0B3B2E] dark:text-[#9BB2A8] dark:hover:text-[#EAF0EC]'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {subTab === 'tasbeeh' ? (
        <div className="mx-auto max-w-xl space-y-6">
          {/* Phrase Selector */}
          <div className="flex flex-wrap justify-center gap-2">
            {TASBEEH_PHRASES.map((phrase) => {
              const active = phrase.id === selectedPhraseId;
              return (
                <button
                  key={phrase.id}
                  type="button"
                  onClick={() => {
                    setSelectedPhraseId(phrase.id);
                    setTasbeehCount(0);
                  }}
                  className={`min-h-[38px] rounded-xl border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'border-[#0B3B2E] bg-[#0B3B2E] text-white dark:border-[#C5A059] dark:bg-[#C5A059] dark:text-[#071310]'
                      : 'border-[#0F513E]/12 bg-white text-[#284239] hover:border-[#C5A059]/50 dark:border-[#C5A059]/18 dark:bg-[#0E211C] dark:text-[#D7E2DC]'
                  }`}
                >
                  {phrase.text}
                </button>
              );
            })}
          </div>

          {/* Main Tasbeeh Surface */}
          <div className="flex flex-col items-center rounded-3xl border border-[#0F513E]/10 bg-white px-6 py-8 text-center dark:border-[#C5A059]/15 dark:bg-[#0E211C]">
            <p className="font-quran text-2xl font-bold text-[#0B3B2E] sm:text-3xl dark:text-[#F3E6C9]">
              {activePhrase.text}
            </p>
            <p className="mt-1 text-xs text-[#6B7F77] dark:text-[#8CA39A]">
              {activePhrase.subtitle}
            </p>

            {/* Large circular interactive Tasbeeh button */}
            <div className="relative my-8 flex h-[232px] w-[232px] items-center justify-center">
              <svg
                className="pointer-events-none absolute inset-0 -rotate-90"
                width="232"
                height="232"
                viewBox="0 0 232 232"
                aria-hidden="true"
              >
                <circle
                  cx="116"
                  cy="116"
                  r={circleRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  className="text-[#0B3B2E]/10 dark:text-white/10"
                />
                {targetCount > 0 && (
                  <circle
                    cx="116"
                    cy="116"
                    r={circleRadius}
                    fill="none"
                    stroke="#C5A059"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={circleCircumference}
                    strokeDashoffset={dashOffset}
                    className="transition-[stroke-dashoffset] duration-200"
                  />
                )}
              </svg>

              <button
                type="button"
                onClick={handleTasbeehTap}
                aria-label="اضغط للتسبيح"
                className={`flex h-[184px] w-[184px] flex-col items-center justify-center rounded-full bg-gradient-to-br from-[#0B3B2E] to-[#0F513E] text-white shadow-md transition-transform duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#C5A059]/50 dark:from-[#124536] dark:to-[#0A2B22] ${
                  pulseActive ? 'scale-[0.94]' : 'hover:scale-[1.02]'
                }`}
              >
                <span className="tabular-nums text-5xl font-semibold leading-none tracking-tight text-white">
                  {tasbeehCount}
                </span>
                <span className="mt-2 text-xs text-[#D9BB7C]">
                  {targetCount > 0 ? `من ${targetCount}` : 'اضغط للتسبيح'}
                </span>
              </button>
            </div>

            {/* Target selector */}
            <div className="mb-6 flex items-center gap-2 text-xs">
              <span className="text-[#6B7F77] dark:text-[#8CA39A]">الهدف:</span>
              {TARGET_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setTargetCount(opt);
                    setTasbeehCount(0);
                  }}
                  className={`min-h-[34px] rounded-lg px-3 font-medium tabular-nums transition-colors ${
                    targetCount === opt
                      ? 'bg-[#0B3B2E]/10 text-[#0B3B2E] dark:bg-[#C5A059]/20 dark:text-[#F3E6C9]'
                      : 'text-[#556B63] hover:bg-[#F4F6F4] dark:text-[#8CA39A] dark:hover:bg-[#142F28]'
                  }`}
                >
                  {opt === 0 ? 'مفتوح' : opt}
                </button>
              ))}
            </div>

            {/* Stats & Reset */}
            <div className="flex w-full items-center justify-between border-t border-[#0F513E]/10 pt-4 text-xs dark:border-[#C5A059]/12">
              <div className="flex items-center gap-4 text-[#476058] dark:text-[#9BB2A8]">
                <span>
                  الدورات:{' '}
                  <strong className="tabular-nums text-[#0B3B2E] dark:text-[#EAF0EC]">
                    {tasbeehCycles}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  الإجمالي:{' '}
                  <strong className="tabular-nums text-[#0B3B2E] dark:text-[#EAF0EC]">
                    {totalLifetime}
                  </strong>
                </span>
              </div>
              <button
                type="button"
                onClick={resetTasbeeh}
                className="flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[#556B63] transition-colors hover:bg-[#F4F6F4] hover:text-[#0B3B2E] dark:text-[#9BB2A8] dark:hover:bg-[#142F28]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>تصفير</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Progress header */}
          <div className="rounded-2xl border border-[#0F513E]/10 bg-white px-5 py-4 dark:border-[#C5A059]/15 dark:bg-[#0E211C]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm font-medium text-[#0B3B2E] dark:text-[#EAF0EC]">
                أُنجز{' '}
                <span className="tabular-nums font-semibold">
                  {completedInCategory} / {activeCategoryItems.length}
                </span>{' '}
                من الأذكار
              </div>
              <div className="flex items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => setHideCompleted((v) => !v)}
                  className="min-h-[36px] rounded-lg px-2.5 font-medium text-[#476058] transition-colors hover:bg-[#F4F6F4] dark:text-[#9BB2A8] dark:hover:bg-[#142F28]"
                >
                  {hideCompleted ? 'إظهار المكتملة' : 'إخفاء المكتملة'}
                </button>
                <button
                  type="button"
                  onClick={resetCategory}
                  className="flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 font-medium text-[#0B3B2E] transition-colors hover:bg-[#F4F6F4] dark:text-[#D9BB7C] dark:hover:bg-[#142F28]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>إعادة الكل</span>
                </button>
              </div>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#0B3B2E]/10 dark:bg-white/10">
              <div
                className="h-full rounded-full bg-[#C5A059] transition-all duration-300"
                style={{width: `${categoryProgressPercent}%`}}
              />
            </div>
          </div>

          {visibleItems.length === 0 ? (
            <div className="rounded-3xl border border-[#0F513E]/10 bg-white px-6 py-12 text-center dark:border-[#C5A059]/15 dark:bg-[#0E211C]">
              <Check className="mx-auto h-8 w-8 text-[#0F513E] dark:text-[#D9BB7C]" />
              <p className="mt-3 text-base font-semibold text-[#0B3B2E] dark:text-[#EAF0EC]">
                تقبّل الله طاعتك، أتممت جميع أذكار هذا القسم
              </p>
              <button
                type="button"
                onClick={resetCategory}
                className="mt-4 rounded-xl bg-[#0B3B2E] px-5 py-2.5 text-xs font-medium text-white dark:bg-[#C5A059] dark:text-[#071310]"
              >
                إعادة القراءة
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {visibleItems.map((dhikr) => {
                const remaining = counts[dhikr.id] ?? dhikr.count;
                const isDone = remaining === 0;
                return (
                  <button
                    key={dhikr.id}
                    type="button"
                    onClick={() => handleTapDhikr(dhikr.id)}
                    className={`flex flex-col justify-between rounded-3xl border p-5 text-right transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059] ${
                      isDone
                        ? 'border-[#0F513E]/25 bg-[#0F513E]/[0.06] opacity-75 dark:border-[#C5A059]/30 dark:bg-[#0F513E]/20'
                        : 'border-[#0F513E]/10 bg-white hover:border-[#C5A059]/50 active:scale-[0.99] dark:border-[#C5A059]/15 dark:bg-[#0E211C] dark:hover:border-[#C5A059]/40'
                    }`}
                  >
                    <p
                      className={`font-quran text-xl leading-[2.1] ${
                        isDone
                          ? 'text-[#3B594F] dark:text-[#A9BFB5]'
                          : 'text-[#11241E] dark:text-[#F1F5F2]'
                      }`}
                    >
                      {dhikr.text}
                    </p>

                    <div className="mt-5 flex items-center justify-between gap-4 border-t border-[#0F513E]/8 pt-3.5 dark:border-[#C5A059]/12">
                      <span className="text-xs leading-relaxed text-[#556B63] dark:text-[#8CA39A]">
                        {dhikr.virtue}
                      </span>

                      <span
                        className={`flex h-11 min-w-[68px] shrink-0 items-center justify-center gap-1 rounded-xl px-3 text-sm font-semibold tabular-nums transition-colors ${
                          isDone
                            ? 'bg-[#0F513E] text-white dark:bg-[#C5A059] dark:text-[#071310]'
                            : 'bg-[#0B3B2E]/[0.07] text-[#0B3B2E] dark:bg-[#C5A059]/18 dark:text-[#F3E6C9]'
                        }`}
                      >
                        {isDone ? (
                          <>
                            <Check className="h-4 w-4" />
                            <span>تم</span>
                          </>
                        ) : (
                          <span>
                            {toArabicDigits(remaining)} / {toArabicDigits(dhikr.count)}
                          </span>
                        )}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
