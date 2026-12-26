import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Bell,
  BellOff,
  BookMarked,
  Check,
  ChevronLeft,
  Compass,
  LayoutGrid,
  Loader2,
  MapPin,
  Navigation,
  RefreshCw,
  Search,
  Settings,
  Sunrise,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AdhanSettings,
  FivePrayerKey,
  getMuezzinById,
  loadAdhanSettings,
  saveAdhanSettings,
} from '../data/adhanSettings';
import {CALCULATION_METHODS, CITIES} from '../data/cities';
import {AladhanData, BookmarkItem, CityOption, LocationState, PrayerTimesMap, TabKey} from '../types';
import {
  formatCountdown,
  formatTime12Ar,
  parseTimeToTodayDate,
  playGentleAdhanChime,
  PRAYER_LABELS_AR,
  toArabicDigits,
} from '../utils/arabic';
import {AdhanSettingsModal} from './AdhanSettingsModal';

interface HomeViewProps {
  location: LocationState;
  onChangeLocation: (loc: LocationState) => void;
  bookmark: BookmarkItem | null;
  onOpenTab: (tab: TabKey) => void;
  onResumeBookmark: () => void;
  onOpenWidgets?: () => void;
}

const FIVE_PRAYERS: (keyof PrayerTimesMap)[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

export const HomeView: React.FC<HomeViewProps> = ({
  location,
  onChangeLocation,
  bookmark,
  onOpenTab,
  onResumeBookmark,
  onOpenWidgets,
}) => {
  const [data, setData] = useState<AladhanData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [citySearch, setCitySearch] = useState('');
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [adhanEnabled, setAdhanEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('sakinah_adhan_chime') !== 'false';
    } catch {
      return true;
    }
  });
  const [adhanSettings, setAdhanSettings] = useState<AdhanSettings>(() => loadAdhanSettings());
  const [lastChimedKey, setLastChimedKey] = useState<string>('');
  const [lastReminderKey, setLastReminderKey] = useState<string>('');
  const [lastIqamaKey, setLastIqamaKey] = useState<string>('');
  const [lastAdhkarKey, setLastAdhkarKey] = useState<string>('');
  const [bannerAlert, setBannerAlert] = useState<{
    title: string;
    subtitle: string;
    actionLabel?: string;
    onAction?: () => void;
  } | null>(null);
  const liveAudioRef = useRef<HTMLAudioElement | null>(null);

  const handleChangeAdhanSettings = (next: AdhanSettings) => {
    setAdhanSettings(next);
    saveAdhanSettings(next);
  };

  const stopLiveAdhanAudio = useCallback(() => {
    if (liveAudioRef.current) {
      liveAudioRef.current.pause();
      liveAudioRef.current.currentTime = 0;
      liveAudioRef.current = null;
    }
  }, []);

  const playSelectedMuezzin = useCallback(
    (mode: 'full' | 'takbeer') => {
      stopLiveAdhanAudio();
      const m = getMuezzinById(adhanSettings.muezzinId);
      const audio = new Audio(m.audioUrl);
      audio.volume = Math.min(1, Math.max(0, adhanSettings.volume / 100));
      liveAudioRef.current = audio;

      let takbeerTimer: number | undefined;
      audio.oncanplay = () => {
        if (mode === 'takbeer') {
          takbeerTimer = window.setTimeout(() => stopLiveAdhanAudio(), 10000);
        }
      };
      audio.onended = () => {
        if (takbeerTimer) window.clearTimeout(takbeerTimer);
      };
      audio.onerror = () => {
        if (takbeerTimer) window.clearTimeout(takbeerTimer);
        playGentleAdhanChime();
      };
      audio.play().catch(() => {
        playGentleAdhanChime();
      });
    },
    [adhanSettings.muezzinId, adhanSettings.volume, stopLiveAdhanAudio],
  );

  useEffect(() => () => stopLiveAdhanAudio(), [stopLiveAdhanAudio]);

  const fetchPrayerTimes = useCallback(async (loc: LocationState) => {
    setLoading(true);
    setError(null);
    try {
      const today = new Date();
      const dd = String(today.getDate()).padStart(2, '0');
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      const yyyy = today.getFullYear();

      const url = `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=${loc.latitude}&longitude=${loc.longitude}&method=${loc.method}`;
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error('تعذر جلب مواقيت الصلاة في الوقت الحالي.');
      }
      const json = await res.json();
      if (json.code !== 200 || !json.data) {
        throw new Error('البيانات الواردة من الخادم غير مكتملة.');
      }

      const d = json.data;
      const hijri = d.date.hijri;
      const gregorianDateAr = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(today);

      const parsed: AladhanData = {
        timings: {
          Fajr: d.timings.Fajr,
          Sunrise: d.timings.Sunrise,
          Dhuhr: d.timings.Dhuhr,
          Asr: d.timings.Asr,
          Maghrib: d.timings.Maghrib,
          Isha: d.timings.Isha,
        },
        hijriWeekdayAr: hijri.weekday?.ar || '',
        hijriDateAr: `${hijri.day} ${hijri.month?.ar || ''} ${hijri.year} هـ`,
        gregorianDateAr,
        timezone: d.meta?.timezone || '',
      };
      setData(parsed);
      try {
        localStorage.setItem(
          'sakinah_last_timings',
          JSON.stringify({locationKey: `${loc.latitude},${loc.longitude},${loc.method}`, date: `${yyyy}-${mm}-${dd}`, parsed}),
        );
      } catch {
        // Ignore storage errors
      }
    } catch (err) {
      // Fallback to cached data for the same location if available
      try {
        const cached = localStorage.getItem('sakinah_last_timings');
        if (cached) {
          const obj = JSON.parse(cached);
          if (obj?.parsed) {
            setData(obj.parsed);
            setError('يُعرض آخر جدول محفوظ لعدم توفر الاتصال بالإنترنت.');
            setLoading(false);
            return;
          }
        }
      } catch {
        // Ignore
      }
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء الاتصال بخدمة المواقيت.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPrayerTimes(location);
  }, [location, fetchPrayerTimes]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowTick(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Compute next prayer OR active post-Adhan Iqama countdown phase
  const nextPrayerInfo = useMemo(() => {
    if (!data) return null;
    const now = new Date(nowTick);

    const schedule = FIVE_PRAYERS.map((key) => ({
      key: key as FivePrayerKey,
      label: PRAYER_LABELS_AR[key],
      timeRaw: data.timings[key],
      date: parseTimeToTodayDate(data.timings[key], 0),
    }));

    // Check if we are currently inside an active Iqama waiting window for any prayer
    if (adhanSettings.iqama.enabled) {
      for (let i = schedule.length - 1; i >= 0; i--) {
        const p = schedule[i];
        const waitMin = adhanSettings.iqama.durations[p.key] ?? 15;
        const iqamaEndMs = p.date.getTime() + waitMin * 60 * 1000;
        if (now.getTime() >= p.date.getTime() && now.getTime() < iqamaEndMs) {
          const remainingSec = Math.max(0, Math.floor((iqamaEndMs - now.getTime()) / 1000));
          const totalMs = Math.max(1, waitMin * 60 * 1000);
          const elapsedMs = now.getTime() - p.date.getTime();
          const iqamaDate = new Date(iqamaEndMs);
          const iqamaTimeStr = `${String(iqamaDate.getHours()).padStart(2, '0')}:${String(iqamaDate.getMinutes()).padStart(2, '0')}`;
          return {
            key: p.key,
            label: p.label,
            timeRaw: iqamaTimeStr,
            remainingSec,
            progress: (elapsedMs / totalMs) * 100,
            isIqamaPhase: true,
          };
        }
      }
    }

    const nextIdx = schedule.findIndex((p) => p.date.getTime() > now.getTime());
    let nextDate: Date;
    let prevDate: Date;
    let nextItem = schedule[0];

    if (nextIdx === -1) {
      nextItem = schedule[0];
      nextDate = parseTimeToTodayDate(schedule[0].timeRaw, 1);
      prevDate = schedule[schedule.length - 1].date;
    } else if (nextIdx === 0) {
      nextItem = schedule[0];
      nextDate = schedule[0].date;
      prevDate = parseTimeToTodayDate(schedule[schedule.length - 1].timeRaw, -1);
    } else {
      nextItem = schedule[nextIdx];
      nextDate = schedule[nextIdx].date;
      prevDate = schedule[nextIdx - 1].date;
    }

    const totalMs = Math.max(1, nextDate.getTime() - prevDate.getTime());
    const elapsedMs = Math.max(0, Math.min(totalMs, now.getTime() - prevDate.getTime()));
    const remainingSec = Math.max(0, Math.floor((nextDate.getTime() - now.getTime()) / 1000));
    const progress = (elapsedMs / totalMs) * 100;

    return {
      key: nextItem.key,
      label: nextItem.label,
      timeRaw: nextItem.timeRaw,
      remainingSec,
      progress,
      isIqamaPhase: false,
    };
  }, [data, nowTick, adhanSettings.iqama]);

  // Trigger Adhan, Pre-Adhan reminder, Iqama alert, and Smart Adhkar reminders
  useEffect(() => {
    if (!data) return;
    const now = new Date(nowTick);
    const dayStr = now.toDateString();

    if (adhanEnabled && nextPrayerInfo) {
      const prayerKey = nextPrayerInfo.key as FivePrayerKey;
      const mode = adhanSettings.perPrayer[prayerKey] ?? 'full';

      // Pre-Adhan reminder
      if (
        !nextPrayerInfo.isIqamaPhase &&
        adhanSettings.preReminderEnabled &&
        mode !== 'silent' &&
        nextPrayerInfo.remainingSec === adhanSettings.preReminderMinutes * 60
      ) {
        const remKey = `rem-${dayStr}-${prayerKey}-${adhanSettings.preReminderMinutes}`;
        if (lastReminderKey !== remKey) {
          setLastReminderKey(remKey);
          playGentleAdhanChime();
          setBannerAlert({
            title: `اقترب موعد صلاة ${nextPrayerInfo.label}`,
            subtitle: `متبقٍ ${toArabicDigits(adhanSettings.preReminderMinutes)} دقائق على رفع الأذان`,
          });
        }
      }

      // Exact prayer arrival
      if (!nextPrayerInfo.isIqamaPhase && nextPrayerInfo.remainingSec === 0 && mode !== 'silent') {
        const todayKey = `${dayStr}-${prayerKey}`;
        if (lastChimedKey !== todayKey) {
          setLastChimedKey(todayKey);
          const m = getMuezzinById(adhanSettings.muezzinId);
          playSelectedMuezzin(mode);
          setBannerAlert({
            title: `حان الآن موعد صلاة ${nextPrayerInfo.label}`,
            subtitle: `${mode === 'takbeer' ? 'تكبير' : 'أذان كامل'} · ${m.nameAr}`,
          });
        }
      }

      // Exact Iqama arrival
      if (
        nextPrayerInfo.isIqamaPhase &&
        adhanSettings.iqama.enabled &&
        nextPrayerInfo.remainingSec === 0
      ) {
        const iqKey = `iq-${dayStr}-${prayerKey}`;
        if (lastIqamaKey !== iqKey) {
          setLastIqamaKey(iqKey);
          if (adhanSettings.iqama.alertType === 'soft_chime') {
            playGentleAdhanChime();
          } else if (adhanSettings.iqama.alertType === 'short_takbeer') {
            playSelectedMuezzin('takbeer');
          }
          setBannerAlert({
            title: `حان الآن موعد إقامة صلاة ${nextPrayerInfo.label}`,
            subtitle: 'أقم الصلاة يرحمك الله',
          });
        }
      }
    }

    // Smart Adhkar Reminders check (exact HH:MM matching within 2 seconds)
    if (now.getSeconds() <= 1) {
      const checkTimeMatch = (targetDate: Date) =>
        now.getHours() === targetDate.getHours() &&
        now.getMinutes() === targetDate.getMinutes();

      const morningCfg = adhanSettings.adhkarReminders.morning;
      if (morningCfg.enabled) {
        const target =
          morningCfg.mode === 'after_prayer'
            ? new Date(
                parseTimeToTodayDate(data.timings.Fajr).getTime() +
                  morningCfg.offsetMinutes * 60000,
              )
            : parseTimeToTodayDate(morningCfg.customTime);
        const key = `adh-m-${dayStr}`;
        if (checkTimeMatch(target) && lastAdhkarKey !== key) {
          setLastAdhkarKey(key);
          playGentleAdhanChime();
          setBannerAlert({
            title: 'حان وقت أذكار الصباح',
            subtitle: 'ابدأ يومك بذكر الله وطمأنينة القلب',
            actionLabel: 'فتح الأذكار',
            onAction: () => {
              setBannerAlert(null);
              onOpenTab('adhkar');
            },
          });
        }
      }

      const eveningCfg = adhanSettings.adhkarReminders.evening;
      if (eveningCfg.enabled) {
        const target =
          eveningCfg.mode === 'after_prayer'
            ? new Date(
                parseTimeToTodayDate(data.timings.Asr).getTime() +
                  eveningCfg.offsetMinutes * 60000,
              )
            : parseTimeToTodayDate(eveningCfg.customTime);
        const key = `adh-e-${dayStr}`;
        if (checkTimeMatch(target) && lastAdhkarKey !== key) {
          setLastAdhkarKey(key);
          playGentleAdhanChime();
          setBannerAlert({
            title: 'حان وقت أذكار المساء',
            subtitle: 'حصّن نفسك بذكر الله مع دخول المساء',
            actionLabel: 'فتح الأذكار',
            onAction: () => {
              setBannerAlert(null);
              onOpenTab('adhkar');
            },
          });
        }
      }

      const sleepCfg = adhanSettings.adhkarReminders.sleep;
      if (sleepCfg.enabled) {
        const target = parseTimeToTodayDate(sleepCfg.customTime);
        const key = `adh-s-${dayStr}`;
        if (checkTimeMatch(target) && lastAdhkarKey !== key) {
          setLastAdhkarKey(key);
          playGentleAdhanChime();
          setBannerAlert({
            title: 'تذكير أذكار النوم',
            subtitle: 'اختم يومك بسكينة وذكر الله',
            actionLabel: 'فتح الأذكار',
            onAction: () => {
              setBannerAlert(null);
              onOpenTab('adhkar');
            },
          });
        }
      }
    }
  }, [
    data,
    nowTick,
    adhanEnabled,
    nextPrayerInfo,
    adhanSettings,
    lastChimedKey,
    lastReminderKey,
    lastIqamaKey,
    lastAdhkarKey,
    playSelectedMuezzin,
    onOpenTab,
  ]);

  const toggleAdhan = () => {
    const nextVal = !adhanEnabled;
    setAdhanEnabled(nextVal);
    try {
      localStorage.setItem('sakinah_adhan_chime', String(nextVal));
    } catch {
      // Ignore
    }
    if (nextVal) {
      playGentleAdhanChime();
    }
  };

  const handleSelectCity = (city: CityOption) => {
    onChangeLocation({
      nameAr: city.nameAr,
      countryAr: city.countryAr,
      latitude: city.latitude,
      longitude: city.longitude,
      method: city.method,
      isAuto: false,
    });
    setShowLocationModal(false);
    setCitySearch('');
  };

  const handleAutoDetectLocation = () => {
    if (!navigator.geolocation) {
      setGeoError('المتصفح لا يدعم تحديد الموقع التلقائي.');
      return;
    }
    setGeoLoading(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const {latitude, longitude} = pos.coords;
        let cityLabel = 'موقعي الحالي';
        let countryLabel = `${latitude.toFixed(2)}°، ${longitude.toFixed(2)}°`;
        try {
          const revRes = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=ar`,
          );
          if (revRes.ok) {
            const rev = await revRes.json();
            if (rev.city || rev.locality) cityLabel = rev.city || rev.locality;
            if (rev.countryName) countryLabel = rev.countryName;
          }
        } catch {
          // Keep coordinate label if reverse geocoding fails
        }
        onChangeLocation({
          nameAr: cityLabel,
          countryAr: countryLabel,
          latitude,
          longitude,
          method: location.method,
          isAuto: true,
        });
        setGeoLoading(false);
        setShowLocationModal(false);
      },
      () => {
        setGeoLoading(false);
        setGeoError('لم يتم السماح بالوصول إلى الموقع. يمكنك اختيار مدينتك من القائمة.');
      },
      {enableHighAccuracy: true, timeout: 10000},
    );
  };

  const filteredCities = useMemo(() => {
    const q = citySearch.trim().toLowerCase();
    if (!q) return CITIES;
    return CITIES.filter(
      (c) => c.nameAr.includes(q) || c.countryAr.includes(q) || c.id.includes(q),
    );
  }, [citySearch]);

  const currentHour = new Date(nowTick).getHours();
  const isMorningTime = currentHour >= 4 && currentHour < 15;

  return (
    <div className="space-y-6">
      {/* Live / Test Adhan Notification Banner */}
      {bannerAlert && (
        <div
          role="status"
          className="fixed left-1/2 top-4 z-[60] flex w-[calc(100%-24px)] max-w-lg -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-[#C5A059]/60 bg-[#0B3B2E] px-4 py-3 text-white shadow-2xl dark:bg-[#10382C]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Bell className="h-5 w-5 shrink-0 text-[#D9BB7C]" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#F3E6C9]">
                {bannerAlert.title}
              </p>
              <p className="truncate text-xs text-[#CDE0D8]">
                {bannerAlert.subtitle}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {bannerAlert.actionLabel && bannerAlert.onAction && (
              <button
                type="button"
                onClick={bannerAlert.onAction}
                className="min-h-[34px] whitespace-nowrap rounded-xl bg-[#C5A059] px-3 text-xs font-semibold text-[#071310] hover:bg-[#D9BB7C]"
              >
                {bannerAlert.actionLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                stopLiveAdhanAudio();
                setBannerAlert(null);
              }}
              aria-label="إغلاق الإشعار"
              className="flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Desktop 2-column grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Hero Prayer Card */}
        <section className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B3B2E] via-[#0F513E] to-[#082B21] p-6 text-[#F5F8F6] shadow-sm sm:p-8 lg:col-span-7">
          <div className="islamic-pattern pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
          <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-[#C5A059]/12 blur-3xl" aria-hidden="true" />

          <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="font-quran text-xl font-bold text-[#F3E6C9] sm:text-2xl">
                {data ? data.hijriDateAr : 'جارٍ تحميل التاريخ الهجري...'}
              </p>
              <p className="text-sm text-[#CDE0D8]">
                {data ? data.gregorianDateAr : 'مواقيت الصلاة الدقيقة حسب موقعك'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowLocationModal(true)}
                className="flex min-h-[40px] items-center gap-2 rounded-full border border-[#C5A059]/35 bg-white/10 px-3.5 py-2 text-xs font-medium text-[#F5F8F6] backdrop-blur-sm transition-colors hover:bg-white/18 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9BB7C]"
              >
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#D9BB7C]" />
                <span className="max-w-[120px] truncate">{location.nameAr}</span>
                <span className="text-[#CDE0D8]">تغيير</span>
              </button>

              <button
                type="button"
                onClick={() => setShowSettingsModal(true)}
                aria-label="إعدادات الأذان والصلاة"
                title="إعدادات الأذان والصلاة"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-[#C5A059]/35 bg-white/10 text-[#F3E6C9] backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9BB7C]"
              >
                <Settings className="h-[18px] w-[18px]" />
              </button>
            </div>
          </div>

          <div className="relative z-10 my-8 space-y-2">
            <p className="text-xs font-medium text-[#D9BB7C]">
              {nextPrayerInfo
                ? nextPrayerInfo.isIqamaPhase
                  ? `الوقت المتبقي لإقامة صلاة ${nextPrayerInfo.label}`
                  : `الوقت المتبقي لصلاة ${nextPrayerInfo.label}`
                : 'الصلاة القادمة'}
            </p>
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div className="tabular-nums text-4xl font-semibold tracking-tight text-white sm:text-5xl">
                {nextPrayerInfo ? formatCountdown(nextPrayerInfo.remainingSec) : '--:--:--'}
              </div>
              {nextPrayerInfo && (
                <div className="text-left">
                  <div className="text-lg font-semibold text-[#F3E6C9]">
                    {nextPrayerInfo.isIqamaPhase
                      ? `إقامة ${nextPrayerInfo.label}`
                      : nextPrayerInfo.label}
                  </div>
                  <div className="tabular-nums text-sm text-[#CDE0D8]">
                    {formatTime12Ar(nextPrayerInfo.timeRaw)}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-4">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-[#D9BB7C] to-[#C5A059] transition-all duration-700"
                  style={{width: `${nextPrayerInfo ? Math.min(100, Math.max(4, nextPrayerInfo.progress)) : 0}%`}}
                />
              </div>
            </div>
          </div>

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/12 pt-4 text-xs text-[#CDE0D8]">
            <div className="flex items-center gap-2">
              {data && (
                <>
                  <Sunrise className="h-4 w-4 text-[#D9BB7C]" />
                  <span>الشروق</span>
                  <span className="tabular-nums font-medium text-white">
                    {formatTime12Ar(data.timings.Sunrise)}
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleAdhan}
                className="flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-[#F5F8F6] transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9BB7C]"
              >
                {adhanEnabled ? (
                  <Bell className="h-3.5 w-3.5 text-[#D9BB7C]" />
                ) : (
                  <BellOff className="h-3.5 w-3.5 text-[#A7C2B7]" />
                )}
                <span>{adhanEnabled ? 'تنبيه الأذان مفعّل' : 'تفعيل تنبيه الأذان'}</span>
              </button>
              <button
                type="button"
                onClick={playGentleAdhanChime}
                title="سماع نغمة التنبيه"
                className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[#D9BB7C] transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9BB7C]"
                aria-label="تجربة نغمة التنبيه"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>

        {/* Daily 5 Prayers Schedule */}
        <section className="flex flex-col justify-between rounded-3xl border border-[#0F513E]/10 bg-white p-5 sm:p-6 dark:border-[#C5A059]/15 dark:bg-[#0E211C] lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#0B3B2E] dark:text-[#EAF0EC]">
                مواقيت الصلوات اليوم
              </h2>
              <p className="text-xs text-[#556B63] dark:text-[#8CA39A]">
                {location.nameAr} · {location.countryAr}
              </p>
            </div>
            <button
              type="button"
              onClick={() => fetchPrayerTimes(location)}
              disabled={loading}
              aria-label="تحديث المواقيت"
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-[#476058] transition-colors hover:bg-[#EDF2EE] disabled:opacity-50 dark:text-[#9BB2A8] dark:hover:bg-[#142F28]"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {error && (
            <div className="mb-3 rounded-xl border border-[#C5A059]/40 bg-[#FBF7EE] px-3 py-2 text-xs text-[#6B5121] dark:border-[#C5A059]/30 dark:bg-[#231D11] dark:text-[#E8CF96]">
              {error}
            </div>
          )}

          {loading && !data ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 py-10 text-sm text-[#556B63] dark:text-[#8CA39A]">
              <Loader2 className="h-6 w-6 animate-spin text-[#0F513E] dark:text-[#D9BB7C]" />
              <span>جارٍ جلب المواقيت الدقيقة...</span>
            </div>
          ) : data ? (
            <ul className="divide-y divide-[#0F513E]/8 dark:divide-[#C5A059]/10">
              {FIVE_PRAYERS.map((prayerKey) => {
                const isNext = nextPrayerInfo?.key === prayerKey;
                const alertMode = adhanSettings.perPrayer[prayerKey as FivePrayerKey] ?? 'full';
                return (
                  <li
                    key={prayerKey}
                    className={`flex items-center justify-between px-3 py-3.5 transition-colors first:rounded-t-xl last:rounded-b-xl ${
                      isNext
                        ? 'rounded-xl bg-[#0B3B2E]/[0.06] dark:bg-[#C5A059]/[0.12]'
                        : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`text-sm font-medium ${
                          isNext
                            ? 'text-[#0B3B2E] font-semibold dark:text-[#F3E6C9]'
                            : 'text-[#284239] dark:text-[#D7E2DC]'
                        }`}
                      >
                        {PRAYER_LABELS_AR[prayerKey]}
                      </span>
                      {isNext && (
                        <span className="text-xs font-medium text-[#9A7835] dark:text-[#D9BB7C]">
                          · القادمة
                        </span>
                      )}
                      {alertMode === 'silent' && (
                        <VolumeX
                          className="h-3.5 w-3.5 text-[#8A9D96]"
                          aria-label="تنبيه صامت"
                        />
                      )}
                      {alertMode === 'takbeer' && (
                        <span className="text-[11px] text-[#7D958C]">· تكبير</span>
                      )}
                    </div>
                    <span
                      className={`tabular-nums text-sm ${
                        isNext
                          ? 'font-semibold text-[#0B3B2E] dark:text-[#F3E6C9]'
                          : 'font-medium text-[#476058] dark:text-[#9BB2A8]'
                      }`}
                    >
                      {formatTime12Ar(data.timings[prayerKey])}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : null}

          <p className="mt-4 text-[11px] text-[#6B7F77] dark:text-[#7D958C]">
            المصدر: خدمة Aladhan وفق طريقة{' '}
            {CALCULATION_METHODS.find((m) => m.id === location.method)?.label || 'أم القرى'}.
          </p>
        </section>
      </div>

      {/* Quiet Reflection Verse */}
      <section className="rounded-3xl border border-[#0F513E]/10 bg-white px-6 py-6 text-center dark:border-[#C5A059]/15 dark:bg-[#0E211C]">
        <p className="text-xs font-medium text-[#9A7835] dark:text-[#D9BB7C]">
          آية وتدبر
        </p>
        <p className="font-quran mx-auto mt-3 max-w-2xl text-2xl leading-relaxed text-[#0B3B2E] sm:text-[26px] dark:text-[#F1F5F2]">
          ﴿ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ ﴾
        </p>
        <p className="mt-2 text-xs text-[#556B63] dark:text-[#8CA39A]">
          سورة الرعد · الآية ٢٨
        </p>
      </section>

      {/* Quick Access Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => (bookmark ? onResumeBookmark() : onOpenTab('quran'))}
          className="group flex items-center justify-between rounded-2xl border border-[#0F513E]/10 bg-white p-4 text-right transition-colors hover:border-[#C5A059]/50 dark:border-[#C5A059]/15 dark:bg-[#0E211C] dark:hover:border-[#C5A059]/45"
        >
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-[#9A7835] dark:text-[#D9BB7C]">
              <BookMarked className="h-3.5 w-3.5 shrink-0" />
              <span>{bookmark ? 'متابعة القراءة' : 'المصحف الشريف'}</span>
            </div>
            <p className="truncate text-sm font-semibold text-[#0B3B2E] dark:text-[#EAF0EC]">
              {bookmark
                ? bookmark.pageNumber
                  ? `${bookmark.surahName} · صفحة ${bookmark.pageNumber}`
                  : `${bookmark.surahName} · آية ${bookmark.ayahNumber}`
                : 'المصحف والختمات اليومية'}
            </p>
          </div>
          <ChevronLeft className="h-4 w-4 shrink-0 text-[#6B7F77] transition-transform group-hover:-translate-x-0.5 dark:text-[#8CA39A]" />
        </button>

        <button
          type="button"
          onClick={() => onOpenTab('adhkar')}
          className="group flex items-center justify-between rounded-2xl border border-[#0F513E]/10 bg-white p-4 text-right transition-colors hover:border-[#C5A059]/50 dark:border-[#C5A059]/15 dark:bg-[#0E211C] dark:hover:border-[#C5A059]/45"
        >
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#9A7835] dark:text-[#D9BB7C]">
              وردك اليومي
            </p>
            <p className="text-sm font-semibold text-[#0B3B2E] dark:text-[#EAF0EC]">
              {isMorningTime ? 'أذكار الصباح والمسبحة' : 'أذكار المساء والنوم'}
            </p>
          </div>
          <ChevronLeft className="h-4 w-4 shrink-0 text-[#6B7F77] transition-transform group-hover:-translate-x-0.5 dark:text-[#8CA39A]" />
        </button>

        <button
          type="button"
          onClick={() => onOpenTab('qibla')}
          className="group flex items-center justify-between rounded-2xl border border-[#0F513E]/10 bg-white p-4 text-right transition-colors hover:border-[#C5A059]/50 dark:border-[#C5A059]/15 dark:bg-[#0E211C] dark:hover:border-[#C5A059]/45"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-[#9A7835] dark:text-[#D9BB7C]">
              <Compass className="h-3.5 w-3.5 shrink-0" />
              <span>اتجاه القبلة</span>
            </div>
            <p className="text-sm font-semibold text-[#0B3B2E] dark:text-[#EAF0EC]">
              بوصلة الكعبة المشرفة
            </p>
          </div>
          <ChevronLeft className="h-4 w-4 shrink-0 text-[#6B7F77] transition-transform group-hover:-translate-x-0.5 dark:text-[#8CA39A]" />
        </button>

        <button
          type="button"
          onClick={() => (onOpenWidgets ? onOpenWidgets() : onOpenTab('library'))}
          className="group flex items-center justify-between rounded-2xl border border-[#0F513E]/10 bg-white p-4 text-right transition-colors hover:border-[#C5A059]/50 dark:border-[#C5A059]/15 dark:bg-[#0E211C] dark:hover:border-[#C5A059]/45"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium text-[#9A7835] dark:text-[#D9BB7C]">
              <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
              <span>استوديو الويدجات</span>
            </div>
            <p className="text-sm font-semibold text-[#0B3B2E] dark:text-[#EAF0EC]">
              تخصيص شاشة الهاتف
            </p>
          </div>
          <ChevronLeft className="h-4 w-4 shrink-0 text-[#6B7F77] transition-transform group-hover:-translate-x-0.5 dark:text-[#8CA39A]" />
        </button>
      </div>

      {/* Location Selector Modal */}
      {showLocationModal && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="location-modal-title"
          onClick={() => setShowLocationModal(false)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl sm:rounded-3xl dark:bg-[#0E211C]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#0F513E]/10 px-5 py-4 dark:border-[#C5A059]/15">
              <h3 id="location-modal-title" className="text-base font-semibold text-[#0B3B2E] dark:text-[#EAF0EC]">
                اختيار المدينة وطريقة الحساب
              </h3>
              <button
                type="button"
                onClick={() => setShowLocationModal(false)}
                aria-label="إغلاق"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-[#476058] hover:bg-[#EDF2EE] dark:text-[#9BB2A8] dark:hover:bg-[#142F28]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto p-5">
              <button
                type="button"
                onClick={handleAutoDetectLocation}
                disabled={geoLoading}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#0B3B2E] px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-[#0F513E] disabled:opacity-60 dark:bg-[#C5A059] dark:text-[#071310] dark:hover:bg-[#D9BB7C]"
              >
                {geoLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Navigation className="h-4 w-4" />
                )}
                <span>تحديد موقعي تلقائياً (GPS)</span>
              </button>

              {geoError && (
                <p className="text-center text-xs text-amber-700 dark:text-amber-300">{geoError}</p>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#556B63] dark:text-[#8CA39A]">
                  طريقة حساب المواقيت
                </label>
                <select
                  value={location.method}
                  onChange={(e) =>
                    onChangeLocation({
                      ...location,
                      method: Number(e.target.value),
                    })
                  }
                  className="min-h-[44px] w-full rounded-xl border border-[#0F513E]/15 bg-[#F4F6F4] px-3 text-sm text-[#11241E] focus:border-[#C5A059] focus:outline-none dark:border-[#C5A059]/20 dark:bg-[#071310] dark:text-[#EAF0EC]"
                >
                  {CALCULATION_METHODS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7F77]" />
                <input
                  type="text"
                  value={citySearch}
                  onChange={(e) => setCitySearch(e.target.value)}
                  placeholder="ابحث عن مدينة أو دولة..."
                  className="min-h-[44px] w-full rounded-xl border border-[#0F513E]/15 bg-[#F4F6F4] pr-10 pl-4 text-sm text-[#11241E] placeholder:text-[#6B7F77] focus:border-[#C5A059] focus:outline-none dark:border-[#C5A059]/20 dark:bg-[#071310] dark:text-[#EAF0EC]"
                />
              </div>

              <ul className="divide-y divide-[#0F513E]/8 dark:divide-[#C5A059]/10">
                {filteredCities.map((city) => {
                  const selected = !location.isAuto && location.nameAr === city.nameAr;
                  return (
                    <li key={city.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectCity(city)}
                        className="flex min-h-[52px] w-full items-center justify-between px-2 py-2.5 text-right transition-colors hover:bg-[#F4F6F4] dark:hover:bg-[#142F28]"
                      >
                        <div>
                          <p className="text-sm font-medium text-[#0B3B2E] dark:text-[#EAF0EC]">
                            {city.nameAr}
                          </p>
                          <p className="text-xs text-[#6B7F77] dark:text-[#8CA39A]">
                            {city.countryAr}
                          </p>
                        </div>
                        {selected && (
                          <Check className="h-4 w-4 shrink-0 text-[#0F513E] dark:text-[#D9BB7C]" />
                        )}
                      </button>
                    </li>
                  );
                })}
                {filteredCities.length === 0 && (
                  <li className="py-6 text-center text-sm text-[#6B7F77] dark:text-[#8CA39A]">
                    لا توجد مدينة مطابقة لبحثك.
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Adhan & Prayer Settings Modal */}
      <AdhanSettingsModal
        open={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        settings={adhanSettings}
        onChangeSettings={handleChangeAdhanSettings}
        calculationMethod={location.method}
        locationLabel={`${location.nameAr} · ${location.countryAr}`}
        onOpenLocationModal={() => setShowLocationModal(true)}
        onChangeCalculationMethod={(methodId) =>
          onChangeLocation({
            ...location,
            method: methodId,
          })
        }
        onTriggerTestNotification={(muezzinName) => {
          setBannerAlert({
            title: 'إشعار تجريبي — حان الآن موعد الصلاة',
            subtitle: `المؤذن المختار: ${muezzinName} · مستوى الصوت ${toArabicDigits(adhanSettings.volume)}%`,
          });
        }}
        onPreviewAdhkarNotification={() => {
          playGentleAdhanChime();
          setBannerAlert({
            title: 'تذكير الأذكار — حصن يومك بذكر الله',
            subtitle: 'اضغط لفتح صفحة الأذكار والمسبحة مباشرة',
            actionLabel: 'فتح الأذكار',
            onAction: () => {
              setShowSettingsModal(false);
              setBannerAlert(null);
              onOpenTab('adhkar');
            },
          });
        }}
      />
    </div>
  );
};
