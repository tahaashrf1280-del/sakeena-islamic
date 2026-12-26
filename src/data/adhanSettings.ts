export type PrayerAlertMode = 'full' | 'takbeer' | 'silent';
export type IqamaAlertType = 'soft_chime' | 'short_takbeer' | 'silent';
export type FivePrayerKey = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';

export interface MuezzinOption {
  id: string;
  nameAr: string;
  originAr: string;
  audioUrl: string;
  fallbackUrl?: string;
}

export interface IqamaSettings {
  enabled: boolean;
  alertType: IqamaAlertType;
  durations: Record<FivePrayerKey, number>; // minutes after Adhan
}

export interface RelativeAdhkarReminder {
  enabled: boolean;
  mode: 'after_prayer' | 'custom';
  offsetMinutes: number;
  customTime: string; // HH:mm 24h
}

export interface SmartAdhkarSettings {
  morning: RelativeAdhkarReminder;
  evening: RelativeAdhkarReminder;
  sleep: {
    enabled: boolean;
    customTime: string; // HH:mm 24h
  };
}

export interface AdhanSettings {
  muezzinId: string;
  perPrayer: Record<FivePrayerKey, PrayerAlertMode>;
  preReminderEnabled: boolean;
  preReminderMinutes: 5 | 10 | 15;
  volume: number; // 0..100
  iqama: IqamaSettings;
  adhkarReminders: SmartAdhkarSettings;
}

export const MUEZZIN_OPTIONS: MuezzinOption[] = [
  {
    id: 'makkah',
    nameAr: 'أذان الحرم المكي',
    originAr: 'المسجد الحرام · مكة المكرمة',
    audioUrl: 'https://archive.org/download/ilmoe.com-kumpulan-adzan/adzan-masjid-al-harom-makkah-mp3.mp3',
    fallbackUrl: 'https://www.islamcan.com/audio/adhan/azan1.mp3',
  },
  {
    id: 'madinah',
    nameAr: 'أذان المسجد النبوي',
    originAr: 'المسجد النبوي · المدينة المنورة',
    audioUrl: 'https://archive.org/download/ilmoe.com-kumpulan-adzan/adzan-masjid-nabawiy-madinah-mp3.mp3',
    fallbackUrl: 'https://www.islamcan.com/audio/adhan/azan2.mp3',
  },
  {
    id: 'alafasy',
    nameAr: 'الشيخ مشاري راشد العفاسي',
    originAr: 'الكويت · أداء هادئ ومؤثر',
    audioUrl: 'https://archive.org/download/ilmoe.com-kumpulan-adzan/Athan%20alafasy%20-%20Mishari%20Alafasy.mp3',
    fallbackUrl: 'https://archive.org/download/adhan.notifications/Mishary_Rashid_al_Afasy_Fajr_Adhan.ogg',
  },
  {
    id: 'abdulbasit',
    nameAr: 'الشيخ عبد الباسط عبد الصمد',
    originAr: 'مصر · المدرسة المصرية الكلاسيكية',
    audioUrl: 'https://www.islamcan.com/audio/adhan/azan1.mp3',
    fallbackUrl: 'https://archive.org/download/ilmoe.com-kumpulan-adzan/adzan-masjid-al-harom-makkah-mp3.mp3',
  },
  {
    id: 'rifaat',
    nameAr: 'الشيخ محمد رفعت',
    originAr: 'مصر · نبرة روحانية عتيقة',
    audioUrl: 'https://www.islamcan.com/audio/adhan/azan2.mp3',
    fallbackUrl: 'https://archive.org/download/ilmoe.com-kumpulan-adzan/adzan-masjid-nabawiy-madinah-mp3.mp3',
  },
];

export const DEFAULT_ADHAN_SETTINGS: AdhanSettings = {
  muezzinId: 'makkah',
  perPrayer: {
    Fajr: 'full',
    Dhuhr: 'full',
    Asr: 'full',
    Maghrib: 'full',
    Isha: 'full',
  },
  preReminderEnabled: true,
  preReminderMinutes: 10,
  volume: 80,
  iqama: {
    enabled: true,
    alertType: 'soft_chime',
    durations: {
      Fajr: 20,
      Dhuhr: 15,
      Asr: 15,
      Maghrib: 10,
      Isha: 15,
    },
  },
  adhkarReminders: {
    morning: {
      enabled: true,
      mode: 'after_prayer',
      offsetMinutes: 15,
      customTime: '06:30',
    },
    evening: {
      enabled: true,
      mode: 'after_prayer',
      offsetMinutes: 20,
      customTime: '17:00',
    },
    sleep: {
      enabled: true,
      customTime: '22:30',
    },
  },
};

const STORAGE_KEY = 'sakinah_adhan_settings';

export function loadAdhanSettings(): AdhanSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_ADHAN_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AdhanSettings>;
    return {
      muezzinId:
        MUEZZIN_OPTIONS.some((m) => m.id === parsed.muezzinId)
          ? (parsed.muezzinId as string)
          : DEFAULT_ADHAN_SETTINGS.muezzinId,
      perPrayer: {
        ...DEFAULT_ADHAN_SETTINGS.perPrayer,
        ...(parsed.perPrayer || {}),
      },
      preReminderEnabled:
        typeof parsed.preReminderEnabled === 'boolean'
          ? parsed.preReminderEnabled
          : DEFAULT_ADHAN_SETTINGS.preReminderEnabled,
      preReminderMinutes:
        parsed.preReminderMinutes === 5 ||
        parsed.preReminderMinutes === 10 ||
        parsed.preReminderMinutes === 15
          ? parsed.preReminderMinutes
          : DEFAULT_ADHAN_SETTINGS.preReminderMinutes,
      volume:
        typeof parsed.volume === 'number'
          ? Math.min(100, Math.max(0, Math.round(parsed.volume)))
          : DEFAULT_ADHAN_SETTINGS.volume,
      iqama: {
        enabled:
          typeof parsed.iqama?.enabled === 'boolean'
            ? parsed.iqama.enabled
            : DEFAULT_ADHAN_SETTINGS.iqama.enabled,
        alertType:
          parsed.iqama?.alertType === 'soft_chime' ||
          parsed.iqama?.alertType === 'short_takbeer' ||
          parsed.iqama?.alertType === 'silent'
            ? parsed.iqama.alertType
            : DEFAULT_ADHAN_SETTINGS.iqama.alertType,
        durations: {
          ...DEFAULT_ADHAN_SETTINGS.iqama.durations,
          ...(parsed.iqama?.durations || {}),
        },
      },
      adhkarReminders: {
        morning: {
          ...DEFAULT_ADHAN_SETTINGS.adhkarReminders.morning,
          ...(parsed.adhkarReminders?.morning || {}),
        },
        evening: {
          ...DEFAULT_ADHAN_SETTINGS.adhkarReminders.evening,
          ...(parsed.adhkarReminders?.evening || {}),
        },
        sleep: {
          ...DEFAULT_ADHAN_SETTINGS.adhkarReminders.sleep,
          ...(parsed.adhkarReminders?.sleep || {}),
        },
      },
    };
  } catch {
    return DEFAULT_ADHAN_SETTINGS;
  }
}

export function saveAdhanSettings(settings: AdhanSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota issues
  }
}

export function getMuezzinById(id: string): MuezzinOption {
  return MUEZZIN_OPTIONS.find((m) => m.id === id) || MUEZZIN_OPTIONS[0];
}
