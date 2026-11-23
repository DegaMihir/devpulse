import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import type { HealthHistory, HealthHistoryPoint, HealthLabel, RepositoryAnalysis } from '@devpulse/shared';
import { config } from '../config';

/**
 * Health-over-time storage.
 *
 * Every fresh analysis saves one small row (score + a few headline numbers) to
 * a local SQLite file, so the dashboard can draw a trend line. Uses Node's
 * built-in `node:sqlite` (Node 22.5+), so there is nothing extra to install.
 * On older Node versions the feature switches itself off and the rest of the
 * app keeps working.
 */

interface Statement {
  run(...params: unknown[]): unknown;
  get(...params: unknown[]): unknown;
  all(...params: unknown[]): unknown[];
}

export interface SqliteDb {
  exec(sql: string): void;
  prepare(sql: string): Statement;
  close(): void;
}

export type SqliteCtor = new (location: string) => SqliteDb;

/** Loads `node:sqlite` at runtime (kept out of the bundler's sight on purpose). */
export function loadSqlite(): SqliteCtor | null {
  try {
    const nodeRequire = createRequire(import.meta.url);
    const mod = nodeRequire('node:sqlite') as { DatabaseSync?: SqliteCtor };
    return mod.DatabaseSync ?? null;
  } catch {
    return null;
  }
}

export interface HistoryOptions {
  /** Minimum gap between two snapshots of the same repo. 0 saves every one. */
  minIntervalMs: number;
  /** Keep at most this many snapshots per repo (oldest are pruned). */
  maxPerRepo: number;
}

interface SnapshotRow {
  taken_at: string;
  score: number;
  label: string;
  stars: number;
  forks: number;
  open_issues: number;
  contributors: number;
  commits_per_week: number;
}

export class HistoryStore {
  constructor(
    private readonly db: SqliteDb,
    private readonly options: HistoryOptions,
  ) {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS health_snapshots (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        repo TEXT NOT NULL,
        taken_at TEXT NOT NULL,
        score INTEGER NOT NULL,
        label TEXT NOT NULL,
        stars INTEGER NOT NULL,
        forks INTEGER NOT NULL,
        open_issues INTEGER NOT NULL,
        contributors INTEGER NOT NULL,
        commits_per_week REAL NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_health_snapshots_repo_time
        ON health_snapshots (repo, taken_at);
    `);
  }

  /** GitHub names are case-insensitive, so store them lower-cased. */
  static key(fullName: string): string {
    return fullName.trim().toLowerCase();
  }

  /**
   * Saves a snapshot unless the previous one for this repo is closer than
   * `minIntervalMs`. Returns true when a row was written.
   */
  record(fullName: string, point: HealthHistoryPoint): boolean {
    const repo = HistoryStore.key(fullName);
    const latest = this.db
      .prepare('SELECT taken_at FROM health_snapshots WHERE repo = ? ORDER BY taken_at DESC, id DESC LIMIT 1')
      .get(repo) as { taken_at: string } | undefined;

    if (latest && this.options.minIntervalMs > 0) {
      const gap = new Date(point.takenAt).getTime() - new Date(latest.taken_at).getTime();
      if (gap < this.options.minIntervalMs) return false;
    }

    this.db
      .prepare(
        `INSERT INTO health_snapshots
           (repo, taken_at, score, label, stars, forks, open_issues, contributors, commits_per_week)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        repo,
        point.takenAt,
        point.score,
        point.label,
        point.stars,
        point.forks,
        point.openIssues,
        point.contributors,
        point.commitsPerWeek,
      );

    this.db
      .prepare(
        `DELETE FROM health_snapshots
          WHERE repo = ?
            AND id NOT IN (
              SELECT id FROM health_snapshots WHERE repo = ?
               ORDER BY taken_at DESC, id DESC LIMIT ?
            )`,
      )
      .run(repo, repo, this.options.maxPerRepo);

    return true;
  }

  /** Snapshots for a repo, oldest first. */
  list(fullName: string, limit = this.options.maxPerRepo): HealthHistoryPoint[] {
    const rows = this.db
      .prepare(
        `SELECT taken_at, score, label, stars, forks, open_issues, contributors, commits_per_week
           FROM health_snapshots
          WHERE repo = ?
          ORDER BY taken_at DESC, id DESC
          LIMIT ?`,
      )
      .all(HistoryStore.key(fullName), limit) as unknown as SnapshotRow[];

    return rows.reverse().map((r) => ({
      takenAt: r.taken_at,
      score: r.score,
      label: r.label as HealthLabel,
      stars: r.stars,
      forks: r.forks,
      openIssues: r.open_issues,
      contributors: r.contributors,
      commitsPerWeek: r.commits_per_week,
    }));
  }

  close(): void {
    this.db.close();
  }
}

// ── Process-wide store ────────────────────────────────────────────────────────

/** undefined = not opened yet, null = unavailable (disabled or unsupported). */
let store: HistoryStore | null | undefined;

function getStore(): HistoryStore | null {
  if (store !== undefined) return store;
  store = null;

  if (!config.history.enabled) {
    console.log('[devpulse] History: disabled (HISTORY_ENABLED=false)');
    return store;
  }

  const Database = loadSqlite();
  if (!Database) {
    console.warn('[devpulse] History: unavailable — needs Node 22.5+ (node:sqlite). Health-over-time is switched off.');
    return store;
  }

  try {
    const file = config.history.dbPath;
    if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
    store = new HistoryStore(new Database(file), {
      minIntervalMs: config.history.minIntervalMs,
      maxPerRepo: config.history.maxPerRepo,
    });
    console.log(`[devpulse] History: saving health snapshots to ${file}`);
  } catch (err) {
    store = null;
    console.warn(`[devpulse] History: could not open the database (${err instanceof Error ? err.message : String(err)}).`);
  }
  return store;
}

/** Opens the database at startup so problems are visible in the log right away. */
export function initHistory(): void {
  getStore();
}

/** Saves the analysis as a snapshot. Never throws — history must not break an analysis. */
export function recordAnalysisSnapshot(analysis: RepositoryAnalysis): void {
  try {
    const target = getStore();
    if (!target) return;
    target.record(analysis.overview.fullName, {
      takenAt: analysis.analyzedAt,
      score: analysis.healthScore.score,
      label: analysis.healthScore.label,
      stars: analysis.overview.stars,
      forks: analysis.overview.forks,
      openIssues: analysis.issues.open,
      contributors: analysis.contributors.length,
      commitsPerWeek: analysis.commitActivity.avgPerWeek,
    });
  } catch (err) {
    console.warn(`[devpulse] History: could not save a snapshot (${err instanceof Error ? err.message : String(err)}).`);
  }
}

export function getRepoHistory(owner: string, repo: string): HealthHistory {
  const fullName = `${owner}/${repo}`;
  try {
    const target = getStore();
    if (!target) return { repo: fullName, available: false, points: [] };
    return { repo: fullName, available: true, points: target.list(fullName) };
  } catch (err) {
    console.warn(`[devpulse] History: could not read snapshots (${err instanceof Error ? err.message : String(err)}).`);
    return { repo: fullName, available: false, points: [] };
  }
}
