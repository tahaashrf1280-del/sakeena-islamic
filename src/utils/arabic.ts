const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)]);
}

export function cleanTimeString(rawTime: string): string {
  return rawTime.split(' ')[0].trim();
}

export function formatTime12Ar(rawTime: string): string {
  const clean = cleanTimeString(rawTime);
  const [hStr, mStr] = clean.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return clean;

  const period = h >= 12 ? 'م' : 'ص';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  const paddedMin = String(m).padStart(2, '0');
  return `${hour12}:${paddedMin} ${period}`;
}

export function parseTimeToTodayDate(rawTime: string, dayOffset = 0): Date {
  const clean = cleanTimeString(rawTime);
  const [hStr, mStr] = clean.split(':');
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(Number(hStr) || 0, Number(mStr) || 0, 0, 0);
  return d;
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return [
    String(hours).padStart(2, '0'),
    String(minutes).padStart(2, '0'),
    String(seconds).padStart(2, '0'),
  ].join(':');
}

/**
 * Plays a gentle, serene harmonic bell chime using the Web Audio API (no external audio URLs).
 */
export function playGentleAdhanChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [293.66, 369.99, 440.0, 587.33]; // Warm D major calm chord progression

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.28);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.28);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.28 + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.28 + 1.8);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.28);
      osc.stop(now + idx * 0.28 + 1.9);
    });
  } catch {
    // Audio playback may be blocked if not triggered by user gesture
  }
}

export const PRAYER_LABELS_AR: Record<string, string> = {
  Fajr: 'الفجر',
  Sunrise: 'الشروق',
  Dhuhr: 'الظهر',
  Asr: 'العصر',
  Maghrib: 'المغرب',
  Isha: 'العشاء',
};
