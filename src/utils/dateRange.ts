export function getCurrentMonthKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getTodayISO(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayISO(now: Date = new Date()): string {
  const prev = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  return getTodayISO(prev);
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const d = new Date(Date.UTC(Number(yStr), Number(mStr) - 1 + deltaMonths, 1));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function shiftDateISO(dateISO: string, deltaDays: number): string {
  if (!isValidISODate(dateISO)) return getTodayISO();
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

export function clampPastOrTodayISO(
  candidate: string,
  fallback: string,
  todayISO: string = getTodayISO()
): string {
  if (!isValidISODate(candidate) || isFutureISODate(candidate, todayISO)) {
    return fallback;
  }
  return candidate;
}

export function periodRange(monthKey: string, firstDayOfMonth: number): { start: string; end: string } {
  const day = Math.min(28, Math.max(1, Math.trunc(firstDayOfMonth || 1)));
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr);
  const monthIdx = Number(mStr) - 1;
  const start = new Date(Date.UTC(year, monthIdx, day));
  const end = new Date(Date.UTC(year, monthIdx + 1, day - 1));
  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
  };
}

export function isValidISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function isFutureISODate(value: string, todayISO: string = getTodayISO()): boolean {
  return isValidISODate(value) && value > todayISO;
}

export function isoToLocalDate(value: string): Date {
  if (!isValidISODate(value)) return new Date();
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}

// Positive minutes east of UTC (e.g. UTC+7 Bangkok = +420).
export function getLocalTzOffsetMinutes(now: Date = new Date()): number {
  return -now.getTimezoneOffset();
}
