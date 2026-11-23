import { describe, expect, it } from 'vitest';
import { computeHealthScore, healthLabel, type HealthInputs } from './healthScoreService';

const NOW = new Date('2025-06-01T00:00:00Z');

function baseInputs(overrides: Partial<HealthInputs> = {}): HealthInputs {
  return {
    lastPushAt: new Date(NOW.getTime() - 2 * 86_400_000).toISOString(),
    issues: { open: 10, closed: 90, avgCloseDays: 4 },
    pullRequests: { merged: 80, open: 10, closed: 10, avgMergeDays: 3 },
    contributors: { total: 42, activeLast90Days: 8, topContributorShare: 0.12, activityDataAvailable: true },
    releases: {
      total: 40,
      firstReleaseAt: new Date(NOW.getTime() - 3 * 365 * 86_400_000).toISOString(),
      lastReleaseAt: new Date(NOW.getTime() - 10 * 86_400_000).toISOString(),
    },
    documentation: {
      hasDescription: true,
      hasTopics: true,
      hasLicense: true,
      hasReadme: true,
      readmeSizeBytes: 8000,
    },
    createdAt: '2020-01-01T00:00:00Z',
    ...overrides,
  };
}

describe('healthLabel', () => {
  it('maps score bands to the documented labels', () => {
    expect(healthLabel(90)).toBe('Excellent');
    expect(healthLabel(89)).toBe('Good');
    expect(healthLabel(75)).toBe('Good');
    expect(healthLabel(74)).toBe('Fair');
    expect(healthLabel(50)).toBe('Fair');
    expect(healthLabel(49)).toBe('Needs Attention');
  });
});

describe('computeHealthScore', () => {
  it('a healthy, actively maintained repo scores Excellent', () => {
    const result = computeHealthScore(baseInputs(), NOW);
    expect(result.score).toBeGreaterThanOrEqual(90);
    expect(result.label).toBe('Excellent');
    expect(result.stars).toBe(5);
  });

  it('a recently-abandoned repo is penalized on recency', () => {
    const result = computeHealthScore(
      baseInputs({ lastPushAt: new Date(NOW.getTime() - 200 * 86_400_000).toISOString() }),
      NOW,
    );
    const recency = result.components.find((c) => c.key === 'recency');
    expect(recency?.score).toBeLessThan(40);
    expect(result.score).toBeLessThan(90);
  });

  it('an abandoned repo with stale data lands in Needs Attention', () => {
    const result = computeHealthScore(
      baseInputs({
        lastPushAt: new Date(NOW.getTime() - 500 * 86_400_000).toISOString(),
        issues: { open: 90, closed: 10, avgCloseDays: 40 },
        pullRequests: { merged: 10, open: 40, closed: 30, avgMergeDays: 30 },
        contributors: { total: 2, activeLast90Days: 0, topContributorShare: 0.9, activityDataAvailable: true },
        releases: {
          total: 1,
          firstReleaseAt: new Date(NOW.getTime() - 3 * 365 * 86_400_000).toISOString(),
          lastReleaseAt: new Date(NOW.getTime() - 400 * 86_400_000).toISOString(),
        },
        documentation: {
          hasDescription: false,
          hasTopics: false,
          hasLicense: false,
          hasReadme: false,
          readmeSizeBytes: null,
        },
      }),
      NOW,
    );
    expect(result.label).toBe('Needs Attention');
    expect(result.score).toBeLessThan(50);
    expect(result.stars).toBeLessThan(3);
  });

  it('handles a repo with no issues, PRs or releases gracefully', () => {
    const result = computeHealthScore(
      baseInputs({
        issues: { open: 0, closed: 0, avgCloseDays: null },
        pullRequests: { merged: 0, open: 0, closed: 0, avgMergeDays: null },
        contributors: { total: 1, activeLast90Days: 1, topContributorShare: 1, activityDataAvailable: true },
        releases: { total: 0, firstReleaseAt: null, lastReleaseAt: null },
      }),
      NOW,
    );
    // Recency + documentation should still keep it out of the floor.
    expect(result.score).toBeGreaterThan(20);
    expect(result.components).toHaveLength(6);
  });

  it('a repo with no contributors scores zero on contributor activity', () => {
    const result = computeHealthScore(
      baseInputs({
        contributors: { total: 0, activeLast90Days: 0, topContributorShare: 0, activityDataAvailable: true },
      }),
      NOW,
    );
    const contributor = result.components.find((c) => c.key === 'contributors');
    expect(contributor?.score).toBe(0);
  });

  it('weights sum to 1 and contributions sum to the final score', () => {
    const result = computeHealthScore(baseInputs(), NOW);
    const weightSum = result.components.reduce((acc, c) => acc + c.weight, 0);
    expect(weightSum).toBeCloseTo(1, 5);
    expect(Math.round(result.components.reduce((acc, c) => acc + c.contribution, 0))).toBe(result.score);
  });

  it('diversity-aware contributor scoring: solo-maintainer repos score lower', () => {
    const solo = computeHealthScore(
      baseInputs({
        contributors: { total: 3, activeLast90Days: 1, topContributorShare: 0.95, activityDataAvailable: true },
      }),
      NOW,
    );
    const diverse = computeHealthScore(
      baseInputs({
        contributors: { total: 3, activeLast90Days: 3, topContributorShare: 0.3, activityDataAvailable: true },
      }),
      NOW,
    );
    expect(diverse.score).toBeGreaterThan(solo.score);
  });

  it('no README / no description meaningfully hurts the score', () => {
    const good = computeHealthScore(baseInputs(), NOW);
    const bad = computeHealthScore(
      baseInputs({
        documentation: { hasDescription: false, hasTopics: false, hasLicense: false, hasReadme: false, readmeSizeBytes: null },
      }),
      NOW,
    );
    const docComponent = bad.components.find((c) => c.key === 'documentation');
    expect(docComponent?.score).toBe(0);
    expect(good.score - bad.score).toBeGreaterThan(5);
  });
});
