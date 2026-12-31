/**
 * Normalizes Arabic text for forgiving search matching (hamza, ta marbuta, alif maqsura, diacritics).
 */
export function normalizeArabic(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '') // strip harakat
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .trim();
}

/**
 * Formats duration in minutes to a concise, natural Arabic string.
 */
export function formatDuration(minutes: number): string {
  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);
    const rem = minutes % 60;
    const hourLabel = hours === 1 ? 'ساعة' : hours === 2 ? 'ساعتان' : `${hours} ساعات`;
    if (rem === 0) return hourLabel;
    return `${hourLabel} و${rem} د`;
  }
  return `${minutes} دقيقة`;
}

/**
 * Formats a scaled numeric value cleanly (e.g. 1.5 instead of 1.5000000001).
 */
function formatNumber(val: number): string {
  const rounded = Math.round(val * 100) / 100;
  if (Number.isInteger(rounded)) return String(rounded);
  return rounded.toFixed(rounded < 1 ? 2 : 1).replace(/\.?0+$/, '');
}

/**
 * Scales leading Western numeric quantities in an Arabic ingredient line by a factor.
 * Example: "2 ملعقة كبيرة ملح صخري" with factor 1.5 -> "3 ملعقة كبيرة ملح صخري"
 */
export function scaleIngredientLine(line: string, factor: number): string {
  if (Math.abs(factor - 1) < 0.001) return line;
  return line.replace(/^(\s*)(\d+(?:\.\d+)?)/, (_, space: string, numStr: string) => {
    const num = parseFloat(numStr);
    if (Number.isNaN(num)) return _;
    return `${space}${formatNumber(num * factor)}`;
  });
}

/**
 * Formats seconds into MM:SS or HH:MM:SS for the kitchen timer display.
 */
export function formatTimerSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}
