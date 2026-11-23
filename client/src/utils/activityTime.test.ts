import { describe, expect, it } from 'vitest';
import {
  MIN_COMMITS_FOR_LABELS,
  buildActivityGrid,
  dayPartOf,
  formatHour,
  isValidTimeZone,
  summarizeActivity,
} from './activityTime';

// 2026-01-05 is a Monday.
const monday = (utcHour: number, utcMinute = 0) =>
  new Date(Date.UTC(2026, 0, 5, utcHour, utcMinute)).toISOString();

describe('buildActivityGrid', () => {
  it('buckets commits by weekday and hour in UTC', () => {
    const grid = buildActivityGrid([monday(9), monday(9, 30), monday(14)], 'UTC');
    expect(grid.total).toBe(3);
    expect(grid.counts[0][9]).toBe(2);
    expect(grid.counts[0][14]).toBe(1);
    expect(grid.max).toBe(2);
  });

  it('converts to another zone, including half-hour offsets and day rollover', () => {
    // 20:00 UTC Monday = 01:30 Tuesday in Asia/Kolkata (+5:30).
    const grid = buildActivityGrid([monday(20)], 'Asia/Kolkata');
    expect(grid.counts[1][1]).toBe(1);
    expect(grid.total).toBe(1);
  });

  it('ignores invalid timestamps and falls back to UTC for an invalid zone', () => {
    const grid = buildActivityGrid(['not-a-date', monday(3)], 'Not/AZone');
    expect(grid.total).toBe(1);
    expect(grid.counts[0][3]).toBe(1);
  });

  it('returns an empty grid for no data', () => {
    const grid = buildActivityGrid([], 'UTC');
    expect(grid.total).toBe(0);
    expect(grid.max).toBe(0);
    expect(summarizeActivity(grid).labels).toEqual([]);
  });
});

describe('summarizeActivity', () => {
  it('finds the peak day and hour', () => {
    const times = [monday(9), monday(9), monday(9), monday(15)];
    const summary = summarizeActivity(buildActivityGrid(times, 'UTC'));
    expect(summary.peakDay).toBe(0);
    expect(summary.peakHour).toBe(9);
  });

  it('adds no labels for a small sample', () => {
    const times = Array.from({ length: MIN_COMMITS_FOR_LABELS - 1 }, () => monday(23));
    expect(summarizeActivity(buildActivityGrid(times, 'UTC')).labels).toEqual([]);
  });

  it('labels a late-night weekday coder', () => {
    const times = Array.from({ length: 30 }, () => monday(23));
    expect(summarizeActivity(buildActivityGrid(times, 'UTC')).labels).toEqual(['Night owl', 'Weekday coder']);
  });

  it('labels a weekend-heavy morning coder', () => {
    // 2026-01-10 is a Saturday.
    const times = Array.from({ length: 30 }, () => new Date(Date.UTC(2026, 0, 10, 8)).toISOString());
    expect(summarizeActivity(buildActivityGrid(times, 'UTC')).labels).toEqual(['Morning coder', 'Weekend-heavy']);
  });
});

describe('helpers', () => {
  it('maps hours to day parts', () => {
    expect(dayPartOf(4)).toBe('Night');
    expect(dayPartOf(5)).toBe('Morning');
    expect(dayPartOf(12)).toBe('Afternoon');
    expect(dayPartOf(17)).toBe('Evening');
    expect(dayPartOf(22)).toBe('Night');
  });

  it('formats hours in 12-hour time', () => {
    expect(formatHour(0)).toBe('12 AM');
    expect(formatHour(9)).toBe('9 AM');
    expect(formatHour(12)).toBe('12 PM');
    expect(formatHour(21)).toBe('9 PM');
  });

  it('validates time zones', () => {
    expect(isValidTimeZone('Asia/Kolkata')).toBe(true);
    expect(isValidTimeZone('Nope/Nothing')).toBe(false);
  });
});
