import React, {useEffect, useRef, useState} from 'react';
import {
  BellRing,
  Check,
  Clock,
  HeartHandshake,
  Loader2,
  MapPin,
  Play,
  SlidersHorizontal,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AdhanSettings,
  FivePrayerKey,
  getMuezzinById,
  IqamaAlertType,
  MUEZZIN_OPTIONS,
  PrayerAlertMode,
} from '../data/adhanSettings';
import {CALCULATION_METHODS} from '../data/cities';
import {playGentleAdhanChime, PRAYER_LABELS_AR, toArabicDigits} from '../utils/arabic';

type SettingsTabKey = 'adhan' | 'iqama' | 'adhkar' | 'calculation';

interface AdhanSettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: AdhanSettings;
  onChangeSettings: (next: AdhanSettings) => void;
  calculationMethod: number;
  locationLabel: string;
  onOpenLocationModal: () => void;
  onChangeCalculationMethod: (methodId: number) => void;
  onTriggerTestNotification: (muezzinName: string) => void;
  onPreviewAdhkarNotification: () => void;
}

const FIVE_PRAYERS: FivePrayerKey[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

const ALERT_MODES: {key: PrayerAlertMode; label: string}[] = [
  {key: 'full', label: 'أذان كامل'},
  {key: 'takbeer', label: 'تكبير فقط'},
  {key: 'silent', label: 'صامت'},
];

const IQAMA_ALERT_TYPES: {key: IqamaAlertType; label: string}[] = [
  {key: 'soft_chime', label: 'صوت تنبيه خفيف'},
  {key: 'short_takbeer', label: 'تكبير قصير'},
  {key: 'silent', label: 'إشعار صامت'},
];

const IQAMA_DURATION_OPTIONS = [5, 10, 12, 15, 20, 25, 30, 35, 40, 45];
const REMINDER_MINUTES: (5 | 10 | 15)[] = [5, 10, 15];
const ADHKAR_OFFSET_OPTIONS = [5, 10, 15, 20, 30, 45];

const MODAL_TABS: {
  key: SettingsTabKey;
  label: string;
  icon: React.ComponentType<{className?: string}>;
}[] = [
  {key: 'adhan', label: 'الأذان والمؤذن', icon: Volume2},
  {key: 'iqama', label: 'الإقامة', icon: Clock},
  {key: 'adhkar', label: 'الأذكار', icon: HeartHandshake},
  {key: 'calculation', label: 'الحساب والموقع', icon: SlidersHorizontal},
];

const SwitchControl: React.FC<{
  checked: boolean;
  label: string;
  onToggle: () => void;
}> = ({checked, label, onToggle}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={onToggle}
    className={`relative h-7 w-12 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059] ${
      checked ? 'bg-[#0B3B2E] dark:bg-[#C5A059]' : 'bg-[#CBD5D0] dark:bg-[#1E352E]'
    }`}
  >
    <span
      className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${
        checked ? 'left-1' : 'left-6'
      }`}
    />
  </button>
);

export const AdhanSettingsModal: React.FC<AdhanSettingsModalProps> = ({
  open,
  onClose,
  settings,
  onChangeSettings,
  calculationMethod,
  locationLabel,
  onOpenLocationModal,
  onChangeCalculationMethod,
  onTriggerTestNotification,
  onPreviewAdhkarNotification,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTabKey>('adhan');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setPlayingId(null);
    setLoadingAudioId(null);
  };

  useEffect(() => {
    if (!open) {
      stopAudio();
      setAudioNotice(null);
    }
    return () => stopAudio();
  }, [open]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = Math.min(1, Math.max(0, settings.volume / 100));
    }
  }, [settings.volume]);

  if (!open) return null;

  const playStream = (id: string, url: string, fallbackUrl?: string, autoStopSec?: number) => {
    stopAudio();
    setAudioNotice(null);
    setLoadingAudioId(id);

    const attemptPlay = (src: string, isRetry: boolean) => {
      const audio = new Audio(src);
      audio.volume = Math.min(1, Math.max(0, settings.volume / 100));
      audioRef.current = audio;

      let stopTimer: number | undefined;
      audio.oncanplay = () => {
        setLoadingAudioId(null);
        setPlayingId(id);
        if (autoStopSec) {
          stopTimer = window.setTimeout(() => {
            if (audioRef.current === audio) stopAudio();
          }, autoStopSec * 1000);
        }
      };
      audio.onended = () => {
        if (stopTimer) window.clearTimeout(stopTimer);
        setPlayingId(null);
        setLoadingAudioId(null);
      };
      audio.onerror = () => {
        if (stopTimer) window.clearTimeout(stopTimer);
        if (!isRetry && fallbackUrl) {
          attemptPlay(fallbackUrl, true);
          return;
        }
        setLoadingAudioId(null);
        setPlayingId(null);
        setAudioNotice('تعذر بث ملف الصوت الخارجي حالياً، تم تشغيل نغمة تنبيه هادئة كبديل.');
        playGentleAdhanChime();
      };
      audio.play().catch(() => {
        if (!isRetry && fallbackUrl) {
          attemptPlay(fallbackUrl, true);
          return;
        }
        setLoadingAudioId(null);
        setPlayingId(null);
        setAudioNotice('المتصفح قيّد التشغيل التلقائي للصوت، تم تشغيل نغمة تنبيه بديلة.');
        playGentleAdhanChime();
      });
    };

    attemptPlay(url, false);
  };

  const handleTogglePreview = (id: string) => {
    if (playingId === id || loadingAudioId === id) {
      stopAudio();
      return;
    }
    const m = getMuezzinById(id);
    playStream(id, m.audioUrl, m.fallbackUrl, 18);
  };

  const handleTestAdhanNow = () => {
    const selected = getMuezzinById(settings.muezzinId);
    onTriggerTestNotification(selected.nameAr);
    playStream('test', selected.audioUrl, selected.fallbackUrl, 15);
  };

  const updatePrayerMode = (prayer: FivePrayerKey, mode: PrayerAlertMode) => {
    onChangeSettings({
      ...settings,
      perPrayer: {...settings.perPrayer, [prayer]: mode},
    });
  };

  const updateIqamaDuration = (prayer: FivePrayerKey, minutes: number) => {
    onChangeSettings({
      ...settings,
      iqama: {
        ...settings.iqama,
        durations: {...settings.iqama.durations, [prayer]: minutes},
      },
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="adhan-settings-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl dark:bg-[#0E211C]"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#0F513E]/10 px-5 py-4 dark:border-[#C5A059]/15">
          <div>
            <h2
              id="adhan-settings-title"
              className="text-base font-semibold text-[#0B3B2E] dark:text-[#F3E6C9]"
            >
              إعدادات الأذان والصلاة
            </h2>
            <p className="text-xs text-[#6B7F77] dark:text-[#8CA39A]">
              تُحفظ جميع الإعدادات تلقائياً في جهازك
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الإعدادات"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-[#476058] transition-colors hover:bg-[#F4F6F4] dark:text-[#9BB2A8] dark:hover:bg-[#142F28]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 4 Organized Tabs */}
        <div className="border-b border-[#0F513E]/10 bg-[#FAFBF9] px-3 py-2 dark:border-[#C5A059]/15 dark:bg-[#081713]">
          <div className="grid grid-cols-4 gap-1">
            {MODAL_TABS.map(({key, label, icon: Icon}) => {
              const isActive = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-medium transition-colors sm:flex-row sm:gap-1.5 sm:text-xs ${
                    isActive
                      ? 'bg-[#0B3B2E] text-white shadow-xs dark:bg-[#C5A059] dark:text-[#071310]'
                      : 'text-[#476058] hover:bg-[#EBF0EC] dark:text-[#9BB2A8] dark:hover:bg-[#142F28]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Tab Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {audioNotice && (
            <div className="rounded-xl border border-[#C5A059]/40 bg-[#FBF7EE] px-3.5 py-2.5 text-xs text-[#6B5121] dark:border-[#C5A059]/30 dark:bg-[#231D11] dark:text-[#E8CF96]">
              {audioNotice}
            </div>
          )}

          {/* TAB 1: الأذان والمؤذن */}
          {activeTab === 'adhan' && (
            <div className="space-y-5">
              <section className="space-y-2.5">
                <h3 className="text-xs font-semibold text-[#9A7835] dark:text-[#D9BB7C]">
                  اختيار صوت المؤذن
                </h3>
                <ul className="divide-y divide-[#0F513E]/8 overflow-hidden rounded-2xl border border-[#0F513E]/10 bg-[#FAFBF9] dark:divide-[#C5A059]/12 dark:border-[#C5A059]/15 dark:bg-[#081713]">
                  {MUEZZIN_OPTIONS.map((m) => {
                    const isSelected = settings.muezzinId === m.id;
                    const isPlaying = playingId === m.id;
                    const isLoading = loadingAudioId === m.id;
                    return (
                      <li
                        key={m.id}
                        className={`flex items-center justify-between gap-3 px-3.5 py-3 transition-colors ${
                          isSelected ? 'bg-[#0B3B2E]/[0.06] dark:bg-[#C5A059]/[0.12]' : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onChangeSettings({...settings, muezzinId: m.id})}
                          className="flex min-w-0 flex-1 items-center gap-3 text-right"
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                              isSelected
                                ? 'border-[#0B3B2E] bg-[#0B3B2E] text-white dark:border-[#C5A059] dark:bg-[#C5A059] dark:text-[#071310]'
                                : 'border-[#0F513E]/25 dark:border-[#C5A059]/30'
                            }`}
                          >
                            {isSelected && <Check className="h-3 w-3" strokeWidth={3} />}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[#0B3B2E] dark:text-[#EAF0EC]">
                              {m.nameAr}
                            </p>
                            <p className="truncate text-[11px] text-[#6B7F77] dark:text-[#8CA39A]">
                              {m.originAr}
                            </p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleTogglePreview(m.id)}
                          className={`flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors ${
                            isPlaying || isLoading
                              ? 'border-[#C5A059] bg-[#C5A059] text-[#071310]'
                              : 'border-[#0F513E]/15 bg-white text-[#0B3B2E] hover:border-[#C5A059]/60 dark:border-[#C5A059]/25 dark:bg-[#0E211C] dark:text-[#F3E6C9]'
                          }`}
                        >
                          {isLoading ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : isPlaying ? (
                            <Square className="h-3 w-3 fill-current" />
                          ) : (
                            <Play className="h-3 w-3 fill-current" />
                          )}
                          <span>{isPlaying ? 'إيقاف' : 'معاينة'}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <section className="space-y-2.5">
                <h3 className="text-xs font-semibold text-[#9A7835] dark:text-[#D9BB7C]">
                  تنبيه كل صلاة على حدة
                </h3>
                <ul className="divide-y divide-[#0F513E]/8 overflow-hidden rounded-2xl border border-[#0F513E]/10 bg-[#FAFBF9] dark:divide-[#C5A059]/12 dark:border-[#C5A059]/15 dark:bg-[#081713]">
                  {FIVE_PRAYERS.map((prayerKey) => {
                    const currentMode = settings.perPrayer[prayerKey];
                    return (
                      <li
                        key={prayerKey}
                        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
                      >
                        <span className="text-sm font-medium text-[#0B3B2E] dark:text-[#EAF0EC]">
                          {PRAYER_LABELS_AR[prayerKey]}
                        </span>
                        <div className="flex items-center gap-1 rounded-xl bg-[#EBF0EC] p-1 dark:bg-[#0E211C]">
                          {ALERT_MODES.map((mode) => (
                            <button
                              key={mode.key}
                              type="button"
                              onClick={() => updatePrayerMode(prayerKey, mode.key)}
                              className={`min-h-[32px] whitespace-nowrap rounded-lg px-2.5 text-[11px] font-medium transition-colors ${
                                currentMode === mode.key
                                  ? mode.key === 'silent'
                                    ? 'bg-[#4E5F58] text-white dark:bg-[#3A4B45]'
                                    : 'bg-[#0B3B2E] text-white dark:bg-[#C5A059] dark:text-[#071310]'
                                  : 'text-[#476058] hover:text-[#0B3B2E] dark:text-[#9BB2A8]'
                              }`}
                            >
                              {mode.label}
                            </button>
                          ))}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>

              {/* Volume Slider */}
              <div className="space-y-2 rounded-2xl border border-[#0F513E]/10 bg-[#FAFBF9] p-4 dark:border-[#C5A059]/15 dark:bg-[#081713]">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 font-medium text-[#0B3B2E] dark:text-[#EAF0EC]">
                    {settings.volume === 0 ? (
                      <VolumeX className="h-4 w-4 text-[#6B7F77]" />
                    ) : (
                      <Volume2 className="h-4 w-4 text-[#C5A059]" />
                    )}
                    <span>مستوى صوت الأذان</span>
                  </span>
                  <span className="tabular-nums font-semibold text-[#0B3B2E] dark:text-[#D9BB7C]">
                    {toArabicDigits(settings.volume)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={settings.volume}
                  onChange={(e) =>
                    onChangeSettings({...settings, volume: Number(e.target.value)})
                  }
                  aria-label="مستوى صوت الأذان"
                  className="h-2 w-full cursor-pointer appearance-none rounded-full bg-[#0B3B2E]/15 accent-[#C5A059] dark:bg-white/15"
                />
              </div>
            </div>
          )}

          {/* TAB 2: تنبيهات إقامة الصلاة */}
          {activeTab === 'iqama' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#0F513E]/10 bg-[#FAFBF9] p-4 dark:border-[#C5A059]/15 dark:bg-[#081713]">
                <div>
                  <p className="text-sm font-semibold text-[#0B3B2E] dark:text-[#EAF0EC]">
                    تفعيل تنبيهات إقامة الصلاة
                  </p>
                  <p className="text-xs text-[#6B7F77] dark:text-[#8CA39A]">
                    يتحول العداد الرئيسي تلقائياً بعد الأذان ليعرض الوقت المتبقي للإقامة
                  </p>
                </div>
                <SwitchControl
                  checked={settings.iqama.enabled}
                  label="تفعيل تنبيهات إقامة الصلاة"
                  onToggle={() =>
                    onChangeSettings({
                      ...settings,
                      iqama: {...settings.iqama, enabled: !settings.iqama.enabled},
                    })
                  }
                />
              </div>

              {settings.iqama.enabled ? (
                <>
                  <section className="space-y-2.5">
                    <h3 className="text-xs font-semibold text-[#9A7835] dark:text-[#D9BB7C]">
                      مدة الانتظار بعد الأذان لكل صلاة
                    </h3>
                    <ul className="divide-y divide-[#0F513E]/8 overflow-hidden rounded-2xl border border-[#0F513E]/10 bg-[#FAFBF9] dark:divide-[#C5A059]/12 dark:border-[#C5A059]/15 dark:bg-[#081713]">
                      {FIVE_PRAYERS.map((prayerKey) => (
                        <li
                          key={prayerKey}
                          className="flex items-center justify-between gap-3 px-4 py-3"
                        >
                          <span className="text-sm font-medium text-[#0B3B2E] dark:text-[#EAF0EC]">
                            {PRAYER_LABELS_AR[prayerKey]}
                          </span>
                          <select
                            value={settings.iqama.durations[prayerKey]}
                            onChange={(e) =>
                              updateIqamaDuration(prayerKey, Number(e.target.value))
                            }
                            aria-label={`مدة انتظار إقامة صلاة ${PRAYER_LABELS_AR[prayerKey]}`}
                            className="min-h-[38px] rounded-xl border border-[#0F513E]/15 bg-white px-3 text-xs font-medium tabular-nums text-[#0B3B2E] focus:border-[#C5A059] focus:outline-none dark:border-[#C5A059]/20 dark:bg-[#0E211C] dark:text-[#F3E6C9]"
                          >
                            {IQAMA_DURATION_OPTIONS.map((m) => (
                              <option key={m} value={m}>
                                {toArabicDigits(m)} دقيقة
                              </option>
                            ))}
                          </select>
                        </li>
                      ))}
                    </ul>
                  </section>

                  <section className="space-y-2.5">
                    <h3 className="text-xs font-semibold text-[#9A7835] dark:text-[#D9BB7C]">
                      نوع تنبيه الإقامة
                    </h3>
                    <div className="grid grid-cols-3 gap-2">
                      {IQAMA_ALERT_TYPES.map((t) => {
                        const active = settings.iqama.alertType === t.key;
                        return (
                          <button
                            key={t.key}
                            type="button"
                            onClick={() =>
                              onChangeSettings({
                                ...settings,
                                iqama: {...settings.iqama, alertType: t.key},
                              })
                            }
                            className={`min-h-[44px] rounded-xl border px-2 text-xs font-medium transition-colors ${
                              active
                                ? 'border-[#0B3B2E] bg-[#0B3B2E] text-white dark:border-[#C5A059] dark:bg-[#C5A059] dark:text-[#071310]'
                                : 'border-[#0F513E]/12 bg-[#FAFBF9] text-[#354E45] hover:border-[#C5A059]/50 dark:border-[#C5A059]/15 dark:bg-[#081713] dark:text-[#C5D4CD]'
                            }`}
                          >
                            {t.label}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                </>
              ) : (
                <p className="py-6 text-center text-xs text-[#6B7F77] dark:text-[#8CA39A]">
                  تم إيقاف تنبيهات الإقامة مؤقتاً. فعّل المفتاح أعلاه لضبط مدد الانتظار.
                </p>
              )}
            </div>
          )}

          {/* TAB 3: التنبيه الذكي للأذكار */}
          {activeTab === 'adhkar' && (
            <div className="space-y-4">
              {/* أذكار الصباح */}
              <div className="space-y-3 rounded-2xl border border-[#0F513E]/10 bg-[#FAFBF9] p-4 dark:border-[#C5A059]/15 dark:bg-[#081713]">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#0B3B2E] dark:text-[#EAF0EC]">
                      أذكار الصباح
                    </p>
                    <p className="text-[11px] text-[#6B7F77] dark:text-[#8CA39A]">
                      {settings.adhkarReminders.morning.mode === 'after_prayer'
                        ? `بعد صلاة الفجر بـ ${toArabicDigits(settings.adhkarReminders.morning.offsetMinutes)} دقيقة`
                        : `الساعة ${settings.adhkarReminders.morning.customTime}`}
                    </p>
                  </div>
                  <SwitchControl
                    checked={settings.adhkarReminders.morning.enabled}
                    label="تفعيل تنبيه أذكار الصباح"
                    onToggle={() =>
                      onChangeSettings({
                        ...settings,
                        adhkarReminders: {
                          ...settings.adhkarReminders,
                          morning: {
                            ...settings.adhkarReminders.morning,
                            enabled: !settings.adhkarReminders.morning.enabled,
                          },
                        },
                      })
                    }
                  />
                </div>

                {settings.adhkarReminders.morning.enabled && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <select
                      value={settings.adhkarReminders.morning.mode}
                      onChange={(e) =>
                        onChangeSettings({
                          ...settings,
                          adhkarReminders: {
                            ...settings.adhkarReminders,
                            morning: {
                              ...settings.adhkarReminders.morning,
                              mode: e.target.value as 'after_prayer' | 'custom',
                            },
                          },
                        })
                      }
                      className="min-h-[38px] rounded-xl border border-[#0F513E]/15 bg-white px-2.5 text-xs text-[#0B3B2E] dark:border-[#C5A059]/20 dark:bg-[#0E211C] dark:text-[#EAF0EC]"
                    >
                      <option value="after_prayer">بعد صلاة الفجر بـ</option>
                      <option value="custom">وقت محدد يدوياً</option>
                    </select>

                    {settings.adhkarReminders.morning.mode === 'after_prayer' ? (
                      <select
                        value={settings.adhkarReminders.morning.offsetMinutes}
                        onChange={(e) =>
                          onChangeSettings({
                            ...settings,
                            adhkarReminders: {
                              ...settings.adhkarReminders,
                              morning: {
                                ...settings.adhkarReminders.morning,
                                offsetMinutes: Number(e.target.value),
                              },
                            },
                          })
                        }
                        className="min-h-[38px] rounded-xl border border-[#0F513E]/15 bg-white px-2.5 text-xs tabular-nums text-[#0B3B2E] dark:border-[#C5A059]/20 dark:bg-[#0E211C] dark:text-[#F3E6C9]"
                      >
                        {ADHKAR_OFFSET_OPTIONS.map((m) => (
                          <option key={m} value={m}>
                            {toArabicDigits(m)} دقيقة
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="time"
                        value={settings.adhkarReminders.morning.customTime}
                        onChange={(e) =>
                          onChangeSettings({
                            ...settings,
                            adhkarReminders: {
                              ...settings.adhkarReminders,
                              morning: {
                                ...settings.adhkarReminders.morning,
                                customTime: e.target.value,
                              },
                            },
                          })
                        }
                        className="min-h-[38px] rounded-xl border border-[#0F513E]/15 bg-white px-2.5 text-xs tabular-nums text-[#0B3B2E] dark:border-[#C5A059]/20 dark:bg-[#0E211C] dark:text-[#F3E6C9]"
                      />
                    )}
                  </div>
                )}
              </div>

              {/* أذكار المساء */}
              <div className="space-y-3 rounded-2xl border border-[#0F513E]/10 bg-[#FAFBF9] p-4 dark:border-[#C5A059]/15 dark:bg-[#081713]">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#0B3B2E] dark:text-[#EAF0EC]">
                      أذكار المساء
                    </p>
                    <p className="text-[11px] text-[#6B7F77] dark:text-[#8CA39A]">
                      {settings.adhkarReminders.evening.mode === 'after_prayer'
                        ? `بعد صلاة العصر بـ ${toArabicDigits(settings.adhkarReminders.evening.offsetMinutes)} دقيقة`
                        : `الساعة ${settings.adhkarReminders.evening.customTime}`}
                    </p>
                  </div>
                  <SwitchControl
                    checked={settings.adhkarReminders.evening.enabled}
                    label="تفعيل تنبيه أذكار المساء"
                    onToggle={() =>
                      onChangeSettings({
                        ...settings,
                        adhkarReminders: {
                          ...settings.adhkarReminders,
                          evening: {
                            ...settings.adhkarReminders.evening,
                            enabled: !settings.adhkarReminders.evening.enabled,
                          },
                        },
                      })
                    }
                  />
                </div>

                {settings.adhkarReminders.evening.enabled && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <select
                      value={settings.adhkarReminders.evening.mode}
                      onChange={(e) =>
                        onChangeSettings({
                          ...settings,
                          adhkarReminders: {
                            ...settings.adhkarReminders,
                            evening: {
                              ...settings.adhkarReminders.evening,
                              mode: e.target.value as 'after_prayer' | 'custom',
                            },
                          },
                        })
                      }
                      className="min-h-[38px] rounded-xl border border-[#0F513E]/15 bg-white px-2.5 text-xs text-[#0B3B2E] dark:border-[#C5A059]/20 dark:bg-[#0E211C] dark:text-[#EAF0EC]"
                    >
                      <option value="after_prayer">بعد صلاة العصر بـ</option>
                      <option value="custom">وقت محدد يدوياً</option>
                    </select>

                    {settings.adhkarReminders.evening.mode === 'after_prayer' ? (
                      <select
                        value={settings.adhkarReminders.evening.offsetMinutes}
                        onChange={(e) =>
                          onChangeSettings({
                            ...settings,
                            adhkarReminders: {
                              ...settings.adhkarReminders,
                              evening: {
                                ...settings.adhkarReminders.evening,
                                offsetMinutes: Number(e.target.value),
                              },
                            },
                          })
                        }
                        className="min-h-[38px] rounded-xl border border-[#0F513E]/15 bg-white px-2.5 text-xs tabular-nums text-[#0B3B2E] dark:border-[#C5A059]/20 dark:bg-[#0E211C] dark:text-[#F3E6C9]"
                      >
                        {ADHKAR_OFFSET_OPTIONS.map((m) => (
                          <option key={m} value={m}>
                            {toArabicDigits(m)} دقيقة
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="time"
                        value={settings.adhkarReminders.evening.customTime}
                        onChange={(e) =>
                          onChangeSettings({
                            ...settings,
                            adhkarReminders: {
                              ...settings.adhkarReminders,
                              evening: {
                                ...settings.adhkarReminders.evening,
                                customTime: e.target.value,
                              },
                            },
                          })
                        }
                        className="min-h-[38px] rounded-xl border border-[#0F513E]/15 bg-white px-2.5 text-xs tabular-nums text-[#0B3B2E] dark:border-[#C5A059]/20 dark:bg-[#0E211C] dark:text-[#F3E6C9]"
                      />
                    )}
                  </div>
                )}
              </div>

              {/* أذكار النوم */}
              <div className="space-y-3 rounded-2xl border border-[#0F513E]/10 bg-[#FAFBF9] p-4 dark:border-[#C5A059]/15 dark:bg-[#081713]">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#0B3B2E] dark:text-[#EAF0EC]">
                      أذكار النوم
                    </p>
                    <p className="text-[11px] text-[#6B7F77] dark:text-[#8CA39A]">
                      وقت التذكير اليومي: {settings.adhkarReminders.sleep.customTime}
                    </p>
                  </div>
                  <SwitchControl
                    checked={settings.adhkarReminders.sleep.enabled}
                    label="تفعيل تنبيه أذكار النوم"
                    onToggle={() =>
                      onChangeSettings({
                        ...settings,
                        adhkarReminders: {
                          ...settings.adhkarReminders,
                          sleep: {
                            ...settings.adhkarReminders.sleep,
                            enabled: !settings.adhkarReminders.sleep.enabled,
                          },
                        },
                      })
                    }
                  />
                </div>

                {settings.adhkarReminders.sleep.enabled && (
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-xs text-[#556B63] dark:text-[#8CA39A]">
                      الوقت المناسب:
                    </span>
                    <input
                      type="time"
                      value={settings.adhkarReminders.sleep.customTime}
                      onChange={(e) =>
                        onChangeSettings({
                          ...settings,
                          adhkarReminders: {
                            ...settings.adhkarReminders,
                            sleep: {
                              ...settings.adhkarReminders.sleep,
                              customTime: e.target.value,
                            },
                          },
                        })
                      }
                      className="min-h-[38px] rounded-xl border border-[#0F513E]/15 bg-white px-3 text-xs tabular-nums text-[#0B3B2E] dark:border-[#C5A059]/20 dark:bg-[#0E211C] dark:text-[#F3E6C9]"
                    />
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={onPreviewAdhkarNotification}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-[#C5A059]/50 bg-[#FBF7EE] px-4 text-xs font-semibold text-[#0B3B2E] transition-colors hover:bg-[#F3E8CE] dark:border-[#C5A059]/40 dark:bg-[#192822] dark:text-[#F3E6C9] dark:hover:bg-[#22352D]"
              >
                <HeartHandshake className="h-4 w-4 text-[#C5A059]" />
                <span>معاينة إشعار الأذكار</span>
              </button>
            </div>
          )}

          {/* TAB 4: الحساب والموقع */}
          {activeTab === 'calculation' && (
            <div className="space-y-4">
              {/* Pre-Adhan Reminder */}
              <div className="space-y-3 rounded-2xl border border-[#0F513E]/10 bg-[#FAFBF9] p-4 dark:border-[#C5A059]/15 dark:bg-[#081713]">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-[#0B3B2E] dark:text-[#EAF0EC]">
                      التنبيه قبل الأذان
                    </p>
                    <p className="text-[11px] text-[#6B7F77] dark:text-[#8CA39A]">
                      إشعار هادئ للاستعداد قبل دخول وقت الصلاة
                    </p>
                  </div>
                  <SwitchControl
                    checked={settings.preReminderEnabled}
                    label="تفعيل التنبيه قبل الأذان"
                    onToggle={() =>
                      onChangeSettings({
                        ...settings,
                        preReminderEnabled: !settings.preReminderEnabled,
                      })
                    }
                  />
                </div>
                {settings.preReminderEnabled && (
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-xs text-[#556B63] dark:text-[#8CA39A]">قبل الصلاة بـ:</span>
                    {REMINDER_MINUTES.map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => onChangeSettings({...settings, preReminderMinutes: mins})}
                        className={`min-h-[34px] rounded-lg px-3 text-xs font-medium tabular-nums transition-colors ${
                          settings.preReminderMinutes === mins
                            ? 'bg-[#0B3B2E] text-white dark:bg-[#C5A059] dark:text-[#071310]'
                            : 'bg-[#EBF0EC] text-[#476058] dark:bg-[#0E211C] dark:text-[#9BB2A8]'
                        }`}
                      >
                        {toArabicDigits(mins)} دقائق
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Calculation Method */}
              <div className="rounded-2xl border border-[#0F513E]/10 bg-[#FAFBF9] p-4 dark:border-[#C5A059]/15 dark:bg-[#081713]">
                <label
                  htmlFor="adhan-calc-method"
                  className="mb-2 block text-xs font-medium text-[#0B3B2E] dark:text-[#EAF0EC]"
                >
                  طريقة حساب المواقيت (تحدّث الأوقات فوراً)
                </label>
                <select
                  id="adhan-calc-method"
                  value={calculationMethod}
                  onChange={(e) => onChangeCalculationMethod(Number(e.target.value))}
                  className="min-h-[44px] w-full rounded-xl border border-[#0F513E]/15 bg-white px-3 text-sm text-[#11241E] focus:border-[#C5A059] focus:outline-none dark:border-[#C5A059]/20 dark:bg-[#0E211C] dark:text-[#EAF0EC]"
                >
                  {CALCULATION_METHODS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Location shortcut */}
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#0F513E]/10 bg-[#FAFBF9] p-4 dark:border-[#C5A059]/15 dark:bg-[#081713]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <MapPin className="h-4 w-4 shrink-0 text-[#C5A059]" />
                  <div className="min-w-0">
                    <p className="text-xs text-[#6B7F77] dark:text-[#8CA39A]">الموقع الحالي</p>
                    <p className="truncate text-sm font-medium text-[#0B3B2E] dark:text-[#EAF0EC]">
                      {locationLabel}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenLocationModal();
                  }}
                  className="min-h-[38px] shrink-0 rounded-xl border border-[#0F513E]/15 bg-white px-3.5 text-xs font-medium text-[#0B3B2E] hover:border-[#C5A059] dark:border-[#C5A059]/25 dark:bg-[#0E211C] dark:text-[#F3E6C9]"
                >
                  تغيير المدينة
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center gap-2.5 border-t border-[#0F513E]/10 bg-white px-5 py-4 dark:border-[#C5A059]/15 dark:bg-[#0E211C]">
          <button
            type="button"
            onClick={handleTestAdhanNow}
            className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#0B3B2E] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0F513E] dark:bg-[#C5A059] dark:text-[#071310] dark:hover:bg-[#D9BB7C]"
          >
            <BellRing className="h-4 w-4" />
            <span>تجربة الأذان الآن</span>
          </button>
          {playingId === 'test' && (
            <button
              type="button"
              onClick={stopAudio}
              className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-2xl border border-[#0F513E]/20 px-4 text-xs font-medium text-[#0B3B2E] hover:bg-[#F4F6F4] dark:border-[#C5A059]/30 dark:text-[#F3E6C9] dark:hover:bg-[#142F28]"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              <span>إيقاف</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
