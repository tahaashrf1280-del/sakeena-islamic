import {CityOption} from '../types';

export const CITIES: CityOption[] = [
  {id: 'makkah', nameAr: 'مكة المكرمة', countryAr: 'السعودية', latitude: 21.4225, longitude: 39.8262, method: 4},
  {id: 'madinah', nameAr: 'المدينة المنورة', countryAr: 'السعودية', latitude: 24.4672, longitude: 39.6112, method: 4},
  {id: 'riyadh', nameAr: 'الرياض', countryAr: 'السعودية', latitude: 24.7136, longitude: 46.6753, method: 4},
  {id: 'jeddah', nameAr: 'جدة', countryAr: 'السعودية', latitude: 21.4858, longitude: 39.1925, method: 4},
  {id: 'cairo', nameAr: 'القاهرة', countryAr: 'مصر', latitude: 30.0444, longitude: 31.2357, method: 5},
  {id: 'alexandria', nameAr: 'الإسكندرية', countryAr: 'مصر', latitude: 31.2001, longitude: 29.9187, method: 5},
  {id: 'dubai', nameAr: 'دبي', countryAr: 'الإمارات', latitude: 25.2048, longitude: 55.2708, method: 16},
  {id: 'abudhabi', nameAr: 'أبوظبي', countryAr: 'الإمارات', latitude: 24.4539, longitude: 54.3773, method: 16},
  {id: 'doha', nameAr: 'الدوحة', countryAr: 'قطر', latitude: 25.2854, longitude: 51.531, method: 10},
  {id: 'kuwait', nameAr: 'الكويت', countryAr: 'الكويت', latitude: 29.3759, longitude: 47.9774, method: 9},
  {id: 'amman', nameAr: 'عمّان', countryAr: 'الأردن', latitude: 31.9454, longitude: 35.9284, method: 3},
  {id: 'jerusalem', nameAr: 'القدس', countryAr: 'فلسطين', latitude: 31.7683, longitude: 35.2137, method: 3},
  {id: 'baghdad', nameAr: 'بغداد', countryAr: 'العراق', latitude: 33.3152, longitude: 44.3661, method: 3},
  {id: 'damascus', nameAr: 'دمشق', countryAr: 'سوريا', latitude: 33.5138, longitude: 36.2765, method: 3},
  {id: 'beirut', nameAr: 'بيروت', countryAr: 'لبنان', latitude: 33.8938, longitude: 35.5018, method: 3},
  {id: 'casablanca', nameAr: 'الدار البيضاء', countryAr: 'المغرب', latitude: 33.5731, longitude: -7.5898, method: 21},
  {id: 'tunis', nameAr: 'تونس', countryAr: 'تونس', latitude: 36.8065, longitude: 10.1815, method: 18},
  {id: 'algiers', nameAr: 'الجزائر', countryAr: 'الجزائر', latitude: 36.7538, longitude: 3.0588, method: 19},
  {id: 'khartoum', nameAr: 'الخرطوم', countryAr: 'السودان', latitude: 15.5007, longitude: 32.5599, method: 5},
  {id: 'istanbul', nameAr: 'إسطنبول', countryAr: 'تركيا', latitude: 41.0082, longitude: 28.9784, method: 13},
  {id: 'london', nameAr: 'لندن', countryAr: 'بريطانيا', latitude: 51.5072, longitude: -0.1276, method: 3},
];

export const CALCULATION_METHODS: {id: number; label: string}[] = [
  {id: 4, label: 'أم القرى — مكة المكرمة'},
  {id: 5, label: 'الهيئة المصرية العامة للمساحة'},
  {id: 3, label: 'رابطة العالم الإسلامي'},
  {id: 2, label: 'الجمعية الإسلامية لأمريكا الشمالية'},
  {id: 16, label: 'دائرة الشؤون الإسلامية بدبي'},
  {id: 10, label: 'دولة قطر'},
  {id: 9, label: 'دولة الكويت'},
  {id: 13, label: 'رئاسة الشؤون الدينية التركية'},
];
