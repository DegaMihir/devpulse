import type { HealthComponent, HealthLabel, HealthScore } from '@devpulse/shared';
import { daysSince } from '../utils/time';

/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  DevPulse Repository Health Score (0 - 100)
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * The score is a weighted composite of six signals, each normalized to 0..100:
 *
 *   weight  component            what it measures
 *   ──────  ──────────────────   ──────────────────────────────────────────────
 *   0.25    Commit recency       How recently the default branch last received
 *                                a push (dampened log decay over 365 days).
 *   0.15    Issue resolution     Closed/(open+closed) ratio + average close
 *                                time (linear decay over a 60-day window).
 *   0.15    PR merge health      Merged/(merged+open+unmerged-closed) ratio +
 *                                average time-to-merge (linear decay over 45 days).
 *   0.20    Contributor health   # of distinct contributors active in the last
 *                                90 days (piecewise) + top-contributor share of
 *                                commits (diversity).
 *   0.15    Release cadence      Releases per year (exponential saturating
 *                                curve) + recency of the last release.
 *   0.10    Documentation        README presence/substance, description,
 *                                topics, license.
 *
 *  final = Σ (componentScore × weight), rounded to an integer.
 *
 *  Labels:  90+ Excellent | 75-89 Good | 50-74 Fair | <50 Needs Attention
 *  Stars:   round(score / 20) → 1..5 stars
 * ─────────────────────────────────────────────────────────────────────────────
 */

export interface HealthInputs {
  /** ISO date of the last push to the default branch. */
  lastPushAt: string | null;
  issues: { open: number; closed: number; avgCloseDays: number | null };
  pullRequests: { merged: number; open: number; closed: number; avgMergeDays: number | null };
  contributors: {
    total: number;
    activeLast90Days: number;
    /** Share (0..1) of all commits made by the single most active contributor. */
    topContributorShare: number;
    /** Whether per-contributor activity data was available to count actives. */
    activityDataAvailable: boolean;
  };
  releases: { total: number; firstReleaseAt: string | null; lastReleaseAt: string | null };
  documentation: {
    hasDescription: boolean;
    hasTopics: boolean;
    hasLicense: boolean;
    hasReadme: boolean;
    readmeSizeBytes: number | null;
  };
  createdAt: string;
}

interface ScoreResult {
  score: number;
  detail: string;
}

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const clamp100 = (n: number) => Math.max(0, Math.min(100, n));

function recencyScore(lastPushAt: string | null, now: Date): ScoreResult {
  const days = daysSince(lastPushAt, now);
  if (!lastPushAt || !Number.isFinite(days)) {
    return { score: 0, detail: 'No recent commit activity could be detected.' };
  }
  if (days === 0) return { score: 100, detail: 'The default branch received a push today.' };
  // Log-scaled decay: loses ~50% around day 60, ~85% by day 300.
  const score = clamp100(100 * (1 - Math.log1p(days) / Math.log1p(365)));
  const when = days === 1 ? 'yesterday' : `${days} days ago`;
  return { score, detail: `Last commit was ${when}.` };
}

function issueScore(issues: HealthInputs['issues']): ScoreResult {
  const { open, closed, avgCloseDays } = issues;
  const total = open + closed;

  if (total === 0) {
    return { score: 75, detail: 'No issue activity found to evaluate.' };
  }

  const closeRate = clamp01(closed / total);
  const rateScore = closeRate * 100;

  // Linear decay over a 60-day "reasonable" close window.
  const timeScore = avgCloseDays === null ? 60 : clamp100(100 * (1 - Math.min(avgCloseDays, 60) / 60));

  const score = rateScore * 0.5 + timeScore * 0.5;
  const detail = `${closed}/${total} issues resolved (${Math.round(closeRate * 100)}%), ` +
    (avgCloseDays === null
      ? 'no close-time data available.'
      : `average close time ${avgCloseDays.toFixed(1)} days.`);
  return { score, detail };
}

function pullRequestScore(prs: HealthInputs['pullRequests']): ScoreResult {
  const { merged, open, closed, avgMergeDays } = prs;
  const total = merged + open + closed;

  if (total === 0) {
    return { score: 70, detail: 'No pull request activity found to evaluate.' };
  }

  const mergeRate = clamp01(merged / total);
  const rateScore = mergeRate * 100;

  // Linear decay over a 45-day "reasonable" merge window.
  const timeScore = avgMergeDays === null ? 60 : clamp100(100 * (1 - Math.min(avgMergeDays, 45) / 45));

  const score = rateScore * 0.55 + timeScore * 0.45;
  const detail = `${merged}/${total} pull requests merged (${Math.round(mergeRate * 100)}%), ` +
    (avgMergeDays === null
      ? 'no merge-time data available.'
      : `average time-to-merge ${avgMergeDays.toFixed(1)} days.`);
  return { score, detail };
}

function contributorScore(c: HealthInputs['contributors']): ScoreResult {
  const total = Math.max(0, c.total);

  if (total === 0) {
    return { score: 0, detail: 'No contributors found.' };
  }

  // Actives are counted from per-contributor weekly stats; without that data
  // we conservatively assume at least one recent contributor.
  const active = c.activityDataAvailable
    ? c.activeLast90Days
    : Math.max(1, Math.round(total * 0.5));

  // Piecewise size curve: 1 → 40, 2 → 60, 3 → 75, 4 → 85, 5+ → 100.
  const sizeScore =
    active >= 5 ? 100 : [0, 40, 60, 75, 85][Math.min(active, 4)];

  // Diversity: a repo where one person writes ~everything gets a low diversity
  // score; a top-share at or below 25% is treated as healthy.
  const share = clamp01(c.topContributorShare);
  const diversityScore = share <= 0.25 ? 100 : clamp100(100 * (1 - (share - 0.25) / 0.75));

  const score = sizeScore * 0.6 + diversityScore * 0.4;
  const detail = `${active} contributor${active === 1 ? '' : 's'} active in the last 90 days; ` +
    `top contributor holds ${Math.round(share * 100)}% of commits.`;
  return { score, detail };
}

function releaseScore(releases: HealthInputs['releases'], now: Date): ScoreResult {
  const { total, firstReleaseAt, lastReleaseAt } = releases;

  if (total === 0 || !lastReleaseAt) {
    return { score: 20, detail: 'No public releases yet.' };
  }

  // Releases per year over the span since the first release.
  const spanMs = now.getTime() - new Date(firstReleaseAt ?? lastReleaseAt).getTime();
  const spanYears = Math.max(0.1, spanMs / (365 * 86_400_000));
  const perYear = total / spanYears;

  // Exponential saturation: 1/yr → ~22, 4/yr → ~63, 12/yr → ~95.
  const freqScore = clamp100(100 * (1 - Math.exp(-perYear / 6)));

  const daysSinceRelease = daysSince(lastReleaseAt, now);
  const recencyScore = daysSinceRelease <= 30 ? 100 : clamp100(100 * (1 - Math.min(daysSinceRelease, 365) / 365));

  const score = freqScore * 0.6 + recencyScore * 0.4;
  const detail = `${total} releases (~${perYear.toFixed(1)}/year); last one ${daysSinceRelease === 0 ? 'today' : `${daysSinceRelease} days ago`}.`;
  return { score, detail };
}

function documentationScore(doc: HealthInputs['documentation']): ScoreResult {
  const parts: string[] = [];
  let score = 0;

  if (doc.hasReadme) {
    score += 25;
    parts.push('README present');
  } else {
    parts.push('no README');
  }

  // Substantive README bonus (≥ 500 bytes of content).
  if (doc.hasReadme && (doc.readmeSizeBytes ?? 0) >= 500) {
    score += 15;
    parts.push('substantive README');
  }

  if (doc.hasDescription) {
    score += 25;
    parts.push('description');
  }

  if (doc.hasTopics) {
    score += 15;
    parts.push('topics');
  }

  if (doc.hasLicense) {
    score += 20;
    parts.push('license');
  }

  return { score, detail: parts.length ? parts.join(', ') + '.' : 'No documentation signals found.' };
}

export const COMPONENT_WEIGHTS: Array<{ key: string; label: string; weight: number }> = [
  { key: 'recency', label: 'Commit recency', weight: 0.25 },
  { key: 'issues', label: 'Issue resolution', weight: 0.15 },
  { key: 'pullRequests', label: 'PR merge health', weight: 0.15 },
  { key: 'contributors', label: 'Contributor activity', weight: 0.20 },
  { key: 'releases', label: 'Release cadence', weight: 0.15 },
  { key: 'documentation', label: 'Documentation', weight: 0.10 },
];

export function computeHealthScore(inputs: HealthInputs, now = new Date()): HealthScore {
  const scores: Record<string, ScoreResult> = {
    recency: recencyScore(inputs.lastPushAt, now),
    issues: issueScore(inputs.issues),
    pullRequests: pullRequestScore(inputs.pullRequests),
    contributors: contributorScore(inputs.contributors),
    releases: releaseScore(inputs.releases, now),
    documentation: documentationScore(inputs.documentation),
  };

  const components: HealthComponent[] = COMPONENT_WEIGHTS.map(({ key, label, weight }) => {
    const { score, detail } = scores[key];
    return {
      key,
      label,
      weight,
      score: Math.round(score),
      contribution: Math.round(score * weight * 100) / 100,
      detail,
    };
  });

  const raw = components.reduce((acc, c) => acc + c.contribution, 0);
  const finalScore = Math.round(clamp100(raw));

  return {
    score: finalScore,
    label: healthLabel(finalScore),
    stars: finalScore > 0 ? Math.max(1, Math.round(finalScore / 20)) : 0,
    components,
    summary: buildHealthSummary(components, finalScore),
  };
}

export function healthLabel(score: number): HealthLabel {
  if (score >= 90) return 'Excellent';
  if (score >= 75) return 'Good';
  if (score >= 50) return 'Fair';
  return 'Needs Attention';
}

function buildHealthSummary(components: HealthComponent[], finalScore: number): string {
  const sorted = [...components].sort((a, b) => b.contribution - a.contribution);
  const strongest = sorted[0];
  const weakest = sorted[sorted.length - 1];
  return `${finalScore}/100 — driven most by ${strongest.label.toLowerCase()} ` +
    `(${strongest.score}/100) and pulled down most by ${weakest.label.toLowerCase()} ` +
    `(${weakest.score}/100).`;
}
