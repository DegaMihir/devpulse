import { afterEach, describe, expect, it } from 'vitest';
import type { HealthHistoryPoint } from '@devpulse/shared';
import { HistoryStore, loadSqlite } from './historyService';

const Database = loadSqlite();
const HOUR = 3_600_000;

function point(hoursFromStart: number, score: number): HealthHistoryPoint {
  return {
    takenAt: new Date(Date.UTC(2026, 0, 1) + hoursFromStart * HOUR).toISOString(),
    score,
    label: score >= 75 ? 'Good' : 'Fair',
    stars: 100 + hoursFromStart,
    forks: 10,
    openIssues: 5,
    contributors: 3,
    commitsPerWeek: 12.5,
  };
}

// node:sqlite needs Node 22.5+; skip (rather than fail) on older runtimes.
describe.skipIf(!Database)('HistoryStore', () => {
  let store: HistoryStore | null = null;

  function open(minIntervalMs = 0, maxPerRepo = 100): HistoryStore {
    store = new HistoryStore(new Database!(':memory:'), { minIntervalMs, maxPerRepo });
    return store;
  }

  afterEach(() => {
    store?.close();
    store = null;
  });

  it('saves snapshots and lists them oldest first', () => {
    const s = open();
    s.record('facebook/react', point(48, 80));
    s.record('facebook/react', point(0, 70));
    s.record('facebook/react', point(24, 75));

    const list = s.list('facebook/react');
    expect(list.map((p) => p.score)).toEqual([70, 75, 80]);
    expect(list[0]).toMatchObject({ forks: 10, openIssues: 5, contributors: 3, commitsPerWeek: 12.5 });
  });

  it('skips a snapshot that is too close to the previous one', () => {
    const s = open(6 * HOUR);
    expect(s.record('a/b', point(0, 60))).toBe(true);
    expect(s.record('a/b', point(5, 61))).toBe(false);
    expect(s.record('a/b', point(6, 62))).toBe(true);
    expect(s.list('a/b').map((p) => p.score)).toEqual([60, 62]);
  });

  it('saves every analysis when the minimum interval is 0', () => {
    const s = open(0);
    expect(s.record('a/b', point(0, 60))).toBe(true);
    expect(s.record('a/b', point(0, 61))).toBe(true);
    expect(s.list('a/b')).toHaveLength(2);
  });

  it('treats repository names case-insensitively', () => {
    const s = open();
    s.record('Facebook/React', point(0, 70));
    expect(s.list('facebook/react')).toHaveLength(1);
  });

  it('keeps repositories separate', () => {
    const s = open();
    s.record('a/one', point(0, 50));
    s.record('a/two', point(0, 90));
    expect(s.list('a/one').map((p) => p.score)).toEqual([50]);
    expect(s.list('a/two').map((p) => p.score)).toEqual([90]);
    expect(s.list('a/none')).toEqual([]);
  });

  it('prunes the oldest snapshots beyond the cap', () => {
    const s = open(0, 3);
    for (let i = 0; i < 5; i += 1) s.record('a/b', point(i, 50 + i));
    expect(s.list('a/b').map((p) => p.score)).toEqual([52, 53, 54]);
  });

  it('limits how many points a read returns, keeping the newest', () => {
    const s = open();
    for (let i = 0; i < 5; i += 1) s.record('a/b', point(i, 50 + i));
    expect(s.list('a/b', 2).map((p) => p.score)).toEqual([53, 54]);
  });
});
