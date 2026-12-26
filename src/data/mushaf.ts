/**
 * Starting page number (1..604) for each of the 114 Surahs in the standard Madinah Mushaf.
 */
export const SURAH_START_PAGES: Record<number, number> = {
  1: 1, 2: 2, 3: 50, 4: 77, 5: 106, 6: 128, 7: 151, 8: 177, 9: 187, 10: 208,
  11: 221, 12: 235, 13: 249, 14: 255, 15: 262, 16: 267, 17: 282, 18: 293, 19: 305, 20: 312,
  21: 322, 22: 332, 23: 342, 24: 350, 25: 359, 26: 367, 27: 377, 28: 385, 29: 396, 30: 404,
  31: 411, 32: 415, 33: 418, 34: 428, 35: 434, 36: 440, 37: 446, 38: 453, 39: 458, 40: 467,
  41: 477, 42: 483, 43: 489, 44: 496, 45: 499, 46: 502, 47: 507, 48: 511, 49: 515, 50: 518,
  51: 520, 52: 523, 53: 526, 54: 528, 55: 531, 56: 534, 57: 537, 58: 542, 59: 545, 60: 549,
  61: 551, 62: 553, 63: 554, 64: 556, 65: 558, 66: 560, 67: 562, 68: 564, 69: 566, 70: 568,
  71: 570, 72: 572, 73: 574, 74: 575, 75: 577, 76: 578, 77: 580, 78: 582, 79: 583, 80: 585,
  81: 586, 82: 587, 83: 587, 84: 589, 85: 590, 86: 591, 87: 591, 88: 592, 89: 593, 90: 594,
  91: 595, 92: 595, 93: 596, 94: 596, 95: 597, 96: 597, 97: 598, 98: 598, 99: 599, 100: 599,
  101: 600, 102: 600, 103: 601, 104: 601, 105: 601, 106: 602, 107: 602, 108: 602, 109: 603, 110: 603,
  111: 603, 112: 604, 113: 604, 114: 604,
};

export const JUZ_START_PAGES: {juz: number; label: string; page: number}[] = [
  {juz: 1, label: 'الجزء الأول', page: 1},
  {juz: 2, label: 'الجزء الثاني', page: 22},
  {juz: 3, label: 'الجزء الثالث', page: 42},
  {juz: 4, label: 'الجزء الرابع', page: 62},
  {juz: 5, label: 'الجزء الخامس', page: 82},
  {juz: 6, label: 'الجزء السادس', page: 102},
  {juz: 7, label: 'الجزء السابع', page: 121},
  {juz: 8, label: 'الجزء الثامن', page: 142},
  {juz: 9, label: 'الجزء التاسع', page: 162},
  {juz: 10, label: 'الجزء العاشر', page: 182},
  {juz: 11, label: 'الجزء الحادي عشر', page: 201},
  {juz: 12, label: 'الجزء الثاني عشر', page: 222},
  {juz: 13, label: 'الجزء الثالث عشر', page: 242},
  {juz: 14, label: 'الجزء الرابع عشر', page: 262},
  {juz: 15, label: 'الجزء الخامس عشر', page: 282},
  {juz: 16, label: 'الجزء السادس عشر', page: 302},
  {juz: 17, label: 'الجزء السابع عشر', page: 322},
  {juz: 18, label: 'الجزء الثامن عشر', page: 342},
  {juz: 19, label: 'الجزء التاسع عشر', page: 362},
  {juz: 20, label: 'الجزء العشرون', page: 382},
  {juz: 21, label: 'الجزء الحادي والعشرون', page: 402},
  {juz: 22, label: 'الجزء الثاني والعشرون', page: 422},
  {juz: 23, label: 'الجزء الثالث والعشرون', page: 442},
  {juz: 24, label: 'الجزء الرابع والعشرون', page: 462},
  {juz: 25, label: 'الجزء الخامس والعشرون', page: 482},
  {juz: 26, label: 'الجزء السادس والعشرون', page: 502},
  {juz: 27, label: 'الجزء السابع والعشرون', page: 522},
  {juz: 28, label: 'الجزء الثامن والعشرون', page: 542},
  {juz: 29, label: 'الجزء التاسع والعشرون', page: 562},
  {juz: 30, label: 'الجزء الثلاثون', page: 582},
];

export const TOTAL_MUSHAF_PAGES = 604;

export function getJuzNameAr(juz: number): string {
  const found = JUZ_START_PAGES.find((item) => item.juz === juz);
  return found ? found.label : `الجزء ${juz}`;
}

export function getWirdRangeForDay(
  startPage: number,
  totalDays: number,
  dayNumber: number,
  pagesPerDay?: number,
): {fromPage: number; toPage: number} {
  const remainingTotalPages = Math.max(1, TOTAL_MUSHAF_PAGES - startPage + 1);
  if (pagesPerDay && pagesPerDay > 0) {
    const fromPage = Math.min(TOTAL_MUSHAF_PAGES, startPage + (dayNumber - 1) * pagesPerDay);
    const toPage = Math.min(TOTAL_MUSHAF_PAGES, fromPage + pagesPerDay - 1);
    return {fromPage, toPage};
  }
  const safeDays = Math.max(1, totalDays);
  const fromPage = startPage + Math.floor(((dayNumber - 1) * remainingTotalPages) / safeDays);
  const nextFrom = startPage + Math.floor((dayNumber * remainingTotalPages) / safeDays);
  const toPage =
    dayNumber >= safeDays
      ? TOTAL_MUSHAF_PAGES
      : Math.max(fromPage, Math.min(TOTAL_MUSHAF_PAGES, nextFrom - 1));
  return {fromPage, toPage};
}
