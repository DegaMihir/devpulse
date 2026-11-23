const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;

/** Whole days between two ISO timestamps (floor), 0 when either is missing. */
export function daysBetween(fromIso: string | null, toIso: string): number {
  if (!fromIso) return 0;
  const diff = new Date(toIso).getTime() - new Date(fromIso).getTime();
  return Math.max(0, Math.floor(diff / DAY_MS));
}

/** Whole hours between two ISO timestamps (floor), 0 when either is missing. */
export function hoursBetween(fromIso: string | null, toIso: string | null): number | null {
  if (!fromIso || !toIso) return null;
  const diff = new Date(toIso).getTime() - new Date(fromIso).getTime();
  if (diff <= 0) return 0;
  return Math.round(diff / HOUR_MS);
}

/** Days since an ISO timestamp relative to "now". */
export function daysSince(iso: string | null, now = new Date()): number {
  if (!iso) return Number.POSITIVE_INFINITY;
  const diff = now.getTime() - new Date(iso).getTime();
  return Math.max(0, Math.floor(diff / DAY_MS));
}

/** Monday of the week that contains the given date (local server time). */
export function startOfWeek(date: Date): Date {
  const day = date.getDay();
  const diff = (day === 0 ? -6 : 1) - day; // shift Sunday -> previous Monday
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate() + diff);
  start.setHours(0, 0, 0, 0);
  return start;
}

/** ISO start of the week containing the given date. */
export function weekOf(date: Date): string {
  return startOfWeek(date).toISOString();
}

/**
 * ISO week-start dates for the trailing `n` weeks, oldest -> newest.
 * e.g. lastNWeeksStarts(3) => [3 weeks ago, 2 weeks ago, current week].
 */
export function lastNWeeksStarts(n: number, now = new Date()): string[] {
  const currentWeek = startOfWeek(now);
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    const d = new Date(currentWeek);
    d.setDate(d.getDate() - i * 7);
    out.push(d.toISOString());
  }
  return out;
}

/** Average of an array of numbers, or null when the array is empty. */
export function average(values: number[]): number | null {
  if (values.length === 0) return null;
  const sum = values.reduce((acc, v) => acc + v, 0);
  return sum / values.length;
}

/** Average of hours between pairs of ISO timestamps. */
export function averageHoursBetween(pairs: Array<[string, string]>): number | null {
  const diffs = pairs
    .map(([from, to]) => hoursBetween(from, to))
    .filter((d): d is number => d !== null);
  return average(diffs);
}
