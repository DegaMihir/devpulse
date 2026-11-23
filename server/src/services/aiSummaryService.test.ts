import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AiMetricsContext } from '@devpulse/shared';
import type { AiProvider } from './aiProviders';
import { fallbackSummary, generateAiSummary, uniqueStrings } from './aiSummaryService';

const context: AiMetricsContext = {
  fullName: 'owner/repo',
  description: 'A test repo',
  stars: 10,
  forks: 1,
  openIssues: 0,
  primaryLanguage: 'TypeScript',
  createdAt: '2024-01-01T00:00:00Z',
  healthScore: { score: 60, label: 'Fair', stars: 3, components: [], summary: '' },
  contributors: { total: 1, activeLast90Days: 1, topCommits: 10, totalCommits: 10 },
  commitActivity: { totalCommits: 10, avgPerWeek: 1 },
  issues: { open: 0, closed: 0, total: 0, closeRate: 0, avgCloseTimeHours: null },
  pullRequests: { merged: 0, open: 0, closed: 0, total: 0, mergeRate: 0, avgMergeTimeHours: null },
  releases: { total: 0, latestTag: null, latestAt: null },
  languages: ['TypeScript'],
};

const provider = (name: AiProvider['name'], model: string, reply: string | null): AiProvider => ({
  name,
  model,
  chat: vi.fn(async () => reply),
});

const goodJson = JSON.stringify({
  summary: 'A healthy project.',
  strengths: ['Fast reviews', 'Fast reviews', ' fast REVIEWS ', 'Clear docs'],
  weaknesses: ['Few maintainers'],
  recommendation: 'Recommended.',
});

afterEach(() => vi.restoreAllMocks());

describe('uniqueStrings', () => {
  it('trims, drops empties and non-strings, and removes repeats ignoring case', () => {
    expect(uniqueStrings([' a ', 'A', '', 'b', 3, null, 'b'])).toEqual(['a', 'b']);
  });
});

describe('fallbackSummary', () => {
  it('never repeats a strength, even for a repo with few real strengths', () => {
    const { strengths, weaknesses } = fallbackSummary(context);
    expect(new Set(strengths).size).toBe(strengths.length);
    expect(new Set(weaknesses).size).toBe(weaknesses.length);
    expect(strengths.length).toBeGreaterThan(0);
  });
});

describe('generateAiSummary', () => {
  it('uses the first provider that answers and labels the summary with it', async () => {
    const first = provider('gemini', 'gemini-test', goodJson);
    const second = provider('ollama', 'llama-test', goodJson);
    const summary = await generateAiSummary(context, [first, second]);

    expect(summary.generatedBy).toBe('gemini');
    expect(summary.model).toBe('gemini-test');
    expect(summary.strengths).toEqual(['Fast reviews', 'Clear docs']);
    expect(second.chat).not.toHaveBeenCalled();
  });

  it('moves on when a provider fails or returns unusable text', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const summary = await generateAiSummary(context, [
      provider('gemini', 'g', null),
      provider('anthropic', 'c', 'not json at all'),
      provider('ollama', 'llama-test', goodJson),
    ]);
    expect(summary.generatedBy).toBe('ollama');
  });

  it('accepts JSON wrapped in extra text', async () => {
    const summary = await generateAiSummary(context, [provider('anthropic', 'c', `Here you go:\n${goodJson}\nThanks`)]);
    expect(summary.generatedBy).toBe('anthropic');
  });

  it('falls back to the rule-based summary when every provider fails or none exist', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect((await generateAiSummary(context, [provider('gemini', 'g', null)])).generatedBy).toBe('fallback');
    expect((await generateAiSummary(context, [])).generatedBy).toBe('fallback');
  });
});
