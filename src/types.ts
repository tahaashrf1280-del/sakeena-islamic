export type TabKey = 'home' | 'quran' | 'adhkar' | 'qibla' | 'library';

export interface CityOption {
  id: string;
  nameAr: string;
  countryAr: string;
  latitude: number;
  longitude: number;
  method: number; // Aladhan API calculation method
}

export interface LocationState {
  nameAr: string;
  countryAr: string;
  latitude: number;
  longitude: number;
  method: number;
  isAuto?: boolean;
}

export interface PrayerTimesMap {
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
}

export interface AladhanData {
  timings: PrayerTimesMap;
  hijriDateAr: string;
  hijriWeekdayAr: string;
  gregorianDateAr: string;
  timezone: string;
}

export interface SurahMeta {
  number: number;
  name: string;
  englishName: string;
  revelationType: 'Meccan' | 'Medinan';
  numberOfAyahs: number;
}

export interface AyahItem {
  number: number;
  numberInSurah: number;
  text: string;
}

export interface MushafAyah {
  number: number; // global ayah number 1..6236
  numberInSurah: number;
  text: string;
  juz: number;
  hizbQuarter: number;
  page: number;
  surah: {
    number: number;
    name: string;
    englishName: string;
    revelationType: 'Meccan' | 'Medinan';
    numberOfAyahs: number;
  };
}

export interface MushafPageData {
  pageNumber: number;
  ayahs: MushafAyah[];
  juzNumber: number;
  surahNames: string[];
}

export interface BookmarkItem {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  pageNumber: number;
  ayahTextPreview: string;
  savedAt: string;
}

export type KhatmaType = 'reading' | 'tadabbur';

export interface KhatmaItem {
  id: string;
  title: string;
  type: KhatmaType;
  totalDays: number;
  currentDay: number; // 1-indexed, up to totalDays + 1 when finished
  pagesPerDay?: number; // used for tadabbur mode
  startPage: number;
  completedDays: number;
  createdAt: string;
  completedAt?: string;
}

export interface ReflectionNote {
  id: string;
  pageNumber: number;
  surahName: string;
  ayahNumber?: number;
  text: string;
  updatedAt: string;
}

export type AdhkarCategory = 'morning' | 'evening' | 'sleep';

export interface DhikrItem {
  id: string;
  text: string;
  count: number;
  virtue: string;
  category: AdhkarCategory;
}

export interface TasbeehPhrase {
  id: string;
  text: string;
  subtitle: string;
}

export interface SeerahMilestone {
  id: string;
  period: string;
  yearLabel: string;
  title: string;
  summary: string;
  keyLesson: string;
}

export interface FeaturedTafsir {
  id: string;
  surahNumber: number;
  surahName: string;
  ayahLabel: string;
  ayahText: string;
  tafsirText: string;
}

export type WallpaperCategory = 'mosques' | 'verses' | 'calligraphy' | 'nature';

export interface WallpaperItem {
  id: string;
  title: string;
  subtitle: string;
  category: WallpaperCategory;
  paletteLabel: string;
  fileName: string;
  // Background photo URL (local generated asset) OR rich CSS gradient palette
  imageUrl?: string;
  bgGradient?: [string, string, string];
  textColor?: string;
  accentColor?: string;
  overlayText?: string;
  overlayRef?: string;
  overlayStyle?: 'verse' | 'calligraphy' | 'none';
  hasGeometricFrame?: boolean;
  scrimOpacity?: number;
}
