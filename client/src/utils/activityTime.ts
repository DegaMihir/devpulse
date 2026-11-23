/**
 * Turns commit timestamps (UTC) into a weekday × hour grid for a chosen time
 * zone, plus a few plain-language labels. All conversion happens here in the
 * browser so any IANA zone (including +5:30 zones and daylight saving) works.
 */

export const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

/** Enough commits to say something about habits; below this we only show the grid. */
export const MIN_COMMITS_FOR_LABELS = 20;

export type DayPart = 'Morning' | 'Afternoon' | 'Evening' | 'Night';

export interface ActivityGrid {
  /** counts[day][hour], day 0 = Mon … 6 = Sun, hour 0–23. */
  counts: number[][];
  total: number;
  max: number;
}

export interface ActivitySummary {
  total: number;
  /** Busiest weekday index (0 = Mon) and hour (0–23), or null with no data. */
  peakDay: number | null;
  peakHour: number | null;
  dayPart: DayPart | null;
  dayPartShare: number;
  /** Share (0–1) of commits made on Saturday or Sunday. */
  weekendShare: number;
  /** Plain-language labels; empty when the sample is too small. */
  labels: string[];
}

const WEEKDAY_INDEX: Record<string, number> = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** Browsers sometimes report an old alias; show the current name instead. */
const ZONE_ALIASES: Record<string, string> = { 'Asia/Calcutta': 'Asia/Kolkata' };

export function browserTimeZone(): string {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!zone) return 'UTC';
    const current = ZONE_ALIASES[zone] ?? zone;
    return isValidTimeZone(current) ? current : 'UTC';
  } catch {
    return 'UTC';
  }
}

export function buildActivityGrid(timestamps: string[], timeZone: string): ActivityGrid {
  const counts = Array.from({ length: 7 }, () => new Array<number>(24).fill(0));
  const zone = isValidTimeZone(timeZone) ? timeZone : 'UTC';
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    weekday: 'short',
    hour: 'numeric',
    hourCycle: 'h23',
  });

  let total = 0;
  let max = 0;
  for (const iso of timestamps) {
    const time = Date.parse(iso);
    if (Number.isNaN(time)) continue;

    let weekday = -1;
    let hour = -1;
    for (const part of formatter.formatToParts(new Date(time))) {
      if (part.type === 'weekday') weekday = WEEKDAY_INDEX[part.value] ?? -1;
      if (part.type === 'hour') hour = Number.parseInt(part.value, 10) % 24;
    }
    if (weekday < 0 || hour < 0 || Number.isNaN(hour)) continue;

    counts[weekday][hour] += 1;
    total += 1;
    max = Math.max(max, counts[weekday][hour]);
  }
  return { counts, total, max };
}

/** Morning 5–11, Afternoon 12–16, Evening 17–21, Night 22–4. */
export function dayPartOf(hour: number): DayPart {
  if (hour >= 5 && hour < 12) return 'Morning';
  if (hour >= 12 && hour < 17) return 'Afternoon';
  if (hour >= 17 && hour < 22) return 'Evening';
  return 'Night';
}

export function summarizeActivity(grid: ActivityGrid): ActivitySummary {
  const empty: ActivitySummary = {
    total: 0,
    peakDay: null,
    peakHour: null,
    dayPart: null,
    dayPartShare: 0,
    weekendShare: 0,
    labels: [],
  };
  if (grid.total === 0) return empty;

  const byDay = grid.counts.map((row) => row.reduce((a, b) => a + b, 0));
  const byHour = Array.from({ length: 24 }, (_, h) => grid.counts.reduce((acc, row) => acc + row[h], 0));
  const peakDay = byDay.indexOf(Math.max(...byDay));
  const peakHour = byHour.indexOf(Math.max(...byHour));

  const parts: Record<DayPart, number> = { Morning: 0, Afternoon: 0, Evening: 0, Night: 0 };
  byHour.forEach((count, hour) => {
    parts[dayPartOf(hour)] += count;
  });
  const [topPart, topCount] = (Object.entries(parts) as Array<[DayPart, number]>).sort((a, b) => b[1] - a[1])[0];
  const dayPartShare = topCount / grid.total;
  const weekendShare = (byDay[5] + byDay[6]) / grid.total;

  const labels: string[] = [];
  if (grid.total >= MIN_COMMITS_FOR_LABELS) {
    if (dayPartShare >= 0.4) {
      labels.push(topPart === 'Night' ? 'Night owl' : `${topPart} coder`);
    } else {
      labels.push('Spread across the day');
    }
    if (weekendShare >= 0.4) labels.push('Weekend-heavy');
    else if (weekendShare < 0.15) labels.push('Weekday coder');
    else labels.push('Weekdays and weekends');
  }

  return { total: grid.total, peakDay, peakHour, dayPart: topPart, dayPartShare, weekendShare, labels };
}

/** 0 → "12 AM", 13 → "1 PM". */
export function formatHour(hour: number): string {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12} ${hour < 12 ? 'AM' : 'PM'}`;
}

/** Common zones for the picker; the browser's own zone is added first by the UI. */
export const COMMON_TIME_ZONES = [
  'UTC',
  'America/Los_Angeles',
  'America/New_York',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
];
