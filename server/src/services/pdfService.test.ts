import { describe, expect, it } from 'vitest';
import type { HealthHistoryPoint, RepositoryAnalysis } from '@devpulse/shared';
import { generatePdfReport } from './pdfService';

const analysis: RepositoryAnalysis = {
  overview: {
    owner: 'owner',
    ownerType: 'User',
    ownerAvatarUrl: '',
    name: 'repo',
    fullName: 'owner/repo',
    description: 'A test repository',
    homepageUrl: null,
    url: 'https://github.com/owner/repo',
    defaultBranch: 'main',
    license: null,
    isArchived: false,
    isFork: false,
    isTemplate: false,
    isPrivate: false,
    hasIssues: true,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    pushedAt: '2026-01-01T00:00:00Z',
    stars: 12,
    forks: 3,
    watchers: 12,
    openIssues: 4,
    primaryLanguage: 'TypeScript',
    topics: [],
    size: 100,
    readme: null,
  },
  contributors: [],
  languages: [],
  commitActivity: { weeks: [], totalCommits: 0, avgPerWeek: 0 },
  issues: { open: 1, closed: 2, total: 3, closeRate: 0.67, avgCloseTimeHours: null, recentTrend: [] },
  pullRequests: { open: 0, closed: 0, merged: 0, total: 0, mergeRate: 0, avgMergeTimeHours: null },
  releases: [],
  healthScore: { score: 55, label: 'Fair', stars: 3, components: [], summary: 'Fair overall.' },
  signals: [
    { key: 'bus-factor', label: 'Bus factor', status: 'bad', value: '1 person', detail: 'One person wrote most of the commits.', url: null },
    { key: 'license', label: 'License', status: 'good', value: 'MIT', detail: 'Released under MIT.', url: 'https://example.com' },
    { key: 'ci', label: 'Automated tests (CI)', status: 'unknown', value: 'No runs found', detail: 'No runs found.', url: null },
  ],
  aiSummary: {
    summary: 'A test summary.',
    strengths: ['One strength'],
    weaknesses: ['One weakness'],
    recommendation: 'Use with caution.',
    generatedBy: 'fallback',
    model: null,
  },
  timeline: [],
  heatmap: [],
  analyzedAt: '2026-01-02T00:00:00Z',
  meta: { fromCache: false, elapsedMs: 10, apiCalls: 5 },
};

const point = (day: number, score: number): HealthHistoryPoint => ({
  takenAt: new Date(Date.UTC(2026, 0, day)).toISOString(),
  score,
  label: 'Fair',
  stars: 12,
  forks: 3,
  openIssues: 4,
  contributors: 1,
  commitsPerWeek: 2,
});

const isPdf = (buffer: Buffer) => buffer.subarray(0, 5).toString('latin1') === '%PDF-';

describe('generatePdfReport', () => {
  it('builds a PDF with signals and no history', async () => {
    expect(isPdf(await generatePdfReport(analysis))).toBe(true);
  });

  it('builds a PDF with a single snapshot, two snapshots and a long history', async () => {
    expect(isPdf(await generatePdfReport(analysis, [point(1, 50)]))).toBe(true);
    expect(isPdf(await generatePdfReport(analysis, [point(1, 50), point(9, 60)]))).toBe(true);
    const long = Array.from({ length: 60 }, (_, i) => point(1 + (i % 28), 40 + (i % 50)));
    expect(isPdf(await generatePdfReport(analysis, long))).toBe(true);
  });

  it('still builds when there are no signals', async () => {
    expect(isPdf(await generatePdfReport({ ...analysis, signals: [] }, [point(1, 50), point(2, 52)]))).toBe(true);
  });

  it('does not add blank footer-only pages', async () => {
    const buffer = await generatePdfReport(analysis);
    const pages = (buffer.toString('latin1').match(/\/Type \/Page\b(?!s)/g) ?? []).length;
    expect(pages).toBeLessThanOrEqual(3);
  });
});
