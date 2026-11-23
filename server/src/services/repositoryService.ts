import type {
  AiMetricsContext,
  ContributorActivity,
  HeatmapWeek,
  IssueStats,
  LanguageShare,
  PullRequestStats,
  RepositoryAnalysis,
  TimelineEvent,
} from '@devpulse/shared';
import { github, searchIssueCount } from './githubService';
import { analysisCache } from './cacheService';
import { computeHealthScore, type HealthInputs } from './healthScoreService';
import { generateAiSummary } from './aiSummaryService';
import { recordAnalysisSnapshot } from './historyService';
import { buildRepoSignals } from './signalsService';
import { averageHoursBetween, lastNWeeksStarts, weekOf } from '../utils/time';
import type {
  GhContributor,
  GhContributorStats,
  GhIssue,
  GhPull,
  GhRelease,
  GhRepo,
} from '../types/github';

const MAX_LANGUAGES = 8;

interface Counter {
  n: number;
}

function call<T>(counter: Counter, fn: () => Promise<T | null>): Promise<T | null> {
  counter.n += 1;
  return fn();
}

function buildOverview(repo: GhRepo, readme: { size?: number; name?: string } | null) {
  return {
    owner: repo.owner.login,
    ownerType: repo.owner.type,
    ownerAvatarUrl: repo.owner.avatar_url,
    name: repo.name,
    fullName: repo.full_name,
    description: repo.description,
    homepageUrl: repo.homepage,
    url: repo.html_url,
    defaultBranch: repo.default_branch,
    license: repo.license ? { key: repo.license.key, name: repo.license.name, spdxId: repo.license.spdx_id, url: repo.license.url } : null,
    isArchived: repo.is_archived,
    isFork: repo.is_fork,
    isTemplate: repo.is_template,
    isPrivate: repo.private,
    hasIssues: repo.has_issues,
    createdAt: repo.created_at,
    updatedAt: repo.updated_at,
    pushedAt: repo.pushed_at,
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    watchers: repo.watchers_count,
    openIssues: repo.open_issues_count,
    primaryLanguage: repo.language,
    topics: repo.topics ?? [],
    size: repo.size,
    readme: readme ? { exists: true, sizeBytes: readme.size ?? null, substantive: (readme.size ?? 0) >= 500 } : null,
  };
}

function buildLanguages(languages: Record<string, number> | null): LanguageShare[] {
  if (!languages) return [];
  const entries = Object.entries(languages).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((acc, [, bytes]) => acc + bytes, 0);
  if (total === 0) return [];

  const top = entries.slice(0, MAX_LANGUAGES);
  const rest = entries.slice(MAX_LANGUAGES);
  const result: LanguageShare[] = top.map(([name, bytes]) => ({
    name,
    bytes,
    percentage: Math.round((bytes / total) * 1000) / 10,
  }));

  if (rest.length > 0) {
    const restBytes = rest.reduce((acc, [, bytes]) => acc + bytes, 0);
    result.push({
      name: 'Other',
      bytes: restBytes,
      percentage: Math.round((restBytes / total) * 1000) / 10,
    });
  }
  return result;
}

function buildContributors(
  stats: GhContributorStats[] | null,
  list: GhContributor[] | null,
  now: number,
): { contributors: ContributorActivity[]; activityDataAvailable: boolean } {
  if (stats && stats.length > 0) {
    // GitHub occasionally returns entries with a null author (deleted/ghost
    // users); skip them so the dashboard never crashes on a missing login.
    const sorted = stats
      .filter((c) => c.author !== null)
      .sort((a, b) => b.total - a.total);
    return {
      activityDataAvailable: true,
      contributors: sorted.map((c) => {
        const author = c.author as { login: string; avatar_url: string };
        const lastWeek = c.weeks.length > 0 ? c.weeks[c.weeks.length - 1] : null;
        const lastTs = lastWeek ? lastWeek.w * 1000 : null;
        return {
          login: author.login,
          avatarUrl: author.avatar_url,
          totalCommits: c.total,
          lastContributionAt: lastTs ? new Date(lastTs).toISOString() : null,
          activeLast90Days: lastTs ? now - lastTs <= 90 * 86_400_000 : false,
          weeks: c.weeks.map((w) => w.c),
        };
      }),
    };
  }

  const fallback = (list ?? []).map((c) => ({
    login: c.login,
    avatarUrl: c.avatar_url,
    totalCommits: c.contributions,
    lastContributionAt: null,
    activeLast90Days: false,
    weeks: [],
  }));
  return { activityDataAvailable: false, contributors: fallback };
}

function buildCommitActivity(
  participation: { all: number[]; owner: number[] } | null,
  codeFrequency: Array<[number, number, number]> | null,
) {
  const all = participation?.all ?? [];
  const starts = lastNWeeksStarts(all.length);
  const cf = codeFrequency ?? [];
  const cfOffset = cf.length - all.length;

  const weeks = all.map((commits, i) => {
    const weekStart = starts[i];
    const weekEnd = new Date(new Date(weekStart).getTime() + 7 * 86_400_000).toISOString();
    const [cfAdd, cfDel] = cfOffset >= 0 ? cf[cfOffset + i] : [0, 0];
    return { weekStart, weekEnd, commits, additions: cfAdd ?? 0, deletions: cfDel ?? 0 };
  });

  const totalCommits = all.reduce((acc, c) => acc + c, 0);
  return {
    weeks,
    totalCommits,
    avgPerWeek: all.length > 0 ? Math.round((totalCommits / all.length) * 10) / 10 : 0,
  };
}

function buildIssueStats(sample: GhIssue[] | null, open: number, closed: number): IssueStats {
  const issues = sample ?? [];
  const sampleIssues = issues.filter((i) => !i.pull_request);

  const closedPairs = sampleIssues
    .filter((i) => i.state === 'closed' && i.closed_at)
    .map((i) => [i.created_at, i.closed_at as string] as [string, string]);

  const now = new Date();
  const starts = lastNWeeksStarts(12, now);
  const recentTrend = starts.map((weekStart) => ({
    weekStart,
    opened: sampleIssues.filter((i) => weekOf(new Date(i.created_at)) === weekStart).length,
    closed: sampleIssues.filter((i) => i.closed_at && weekOf(new Date(i.closed_at)) === weekStart).length,
  }));

  const total = open + closed;
  return {
    open,
    closed,
    total,
    closeRate: total > 0 ? Math.round((closed / total) * 1000) / 1000 : 0,
    avgCloseTimeHours: averageHoursBetween(closedPairs),
    recentTrend,
  };
}

function buildPullRequestStats(
  sample: GhPull[] | null,
  open: number,
  closedUnmerged: number,
  merged: number,
): PullRequestStats {
  const pulls = sample ?? [];
  const mergedPairs = pulls
    .filter((p) => p.merged_at)
    .map((p) => [p.created_at, p.merged_at as string] as [string, string]);

  const total = open + closedUnmerged + merged;
  return {
    open,
    closed: closedUnmerged,
    merged,
    total,
    mergeRate: total > 0 ? Math.round((merged / total) * 1000) / 1000 : 0,
    avgMergeTimeHours: averageHoursBetween(mergedPairs),
  };
}

function buildReleases(raw: GhRelease[] | null) {
  return (raw ?? []).map((r) => ({
    tagName: r.tag_name,
    name: r.name,
    publishedAt: r.published_at,
    url: r.html_url,
    isPrerelease: r.prerelease,
    isDraft: r.draft,
    author: r.author?.login ?? 'unknown',
    bodyLength: r.body?.length ?? 0,
  }));
}

function buildTimeline(overview: RepositoryAnalysis['overview'], releases: RepositoryAnalysis['releases']): TimelineEvent[] {
  const events: TimelineEvent[] = [
    {
      date: overview.createdAt,
      title: 'Repository created',
      description: `${overview.fullName} was created on GitHub.`,
      kind: 'created',
    },
  ];

  for (const release of releases.slice(0, 8)) {
    if (!release.publishedAt) continue;
    events.push({
      date: release.publishedAt,
      title: `Released ${release.tagName}`,
      description: release.name ?? 'Version release',
      kind: 'release',
    });
  }

  events.push({
    date: overview.pushedAt,
    title: 'Latest activity',
    description: 'Last push to the default branch.',
    kind: 'milestone',
  });

  return events.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

/**
 * Builds a GitHub-style contribution heatmap for the trailing weeks.
 * Daily counts are derived deterministically from the weekly totals GitHub
 * reports (approximate at day granularity, exact at week granularity).
 */
function buildHeatmap(participation: { all: number[]; owner: number[] } | null): HeatmapWeek[] {
  const all = participation?.all ?? [];
  if (all.length === 0) return [];
  const starts = lastNWeeksStarts(all.length);
  return starts.map((weekStart, i) => {
    const total = all[i];
    const base = Math.floor(total / 7);
    const remainder = total % 7;
    const days = Array.from({ length: 7 }, (_, d) => {
      const date = new Date(new Date(weekStart).getTime() + d * 86_400_000);
      return { date: date.toISOString(), count: base + (d < remainder ? 1 : 0) };
    });
    return { weekStart, total, days };
  });
}

async function fetchAccurateCounts(
  owner: string,
  repo: string,
  ownerType: string,
  counter: Counter,
  sampleIssues: GhIssue[] | null,
  samplePulls: GhPull[] | null,
) {
  // GitHub's `repo:owner/name` search qualifier is unreliable (422 "cannot be
  // searched"), so we scope with `org:`/`user:` + `repo:<name>` instead.
  const ownerQual = ownerType === 'Organization' ? `org:${owner}` : `user:${owner}`;
  const q = (suffix: string) => `${ownerQual} repo:${repo} ${suffix}`;

  const issuesOpen = await searchIssueCount(q('is:issue state:open'));
  const issuesClosed = await searchIssueCount(q('is:issue state:closed'));
  const prOpen = await searchIssueCount(q('is:pr state:open'));
  const prClosed = await searchIssueCount(q('is:pr state:closed'));
  const prMerged = await searchIssueCount(q('is:pr is:merged'));

  counter.n += 5;

  const sampleIssuesOnly = (sampleIssues ?? []).filter((i) => !i.pull_request);
  const samplePullsOnly = samplePulls ?? [];
  const fallback = (value: number | null, fallbackValue: number) =>
    value === null ? fallbackValue : value;

  return {
    issuesOpen: fallback(issuesOpen, sampleIssuesOnly.filter((i) => i.state === 'open').length),
    issuesClosed: fallback(issuesClosed, sampleIssuesOnly.filter((i) => i.state === 'closed').length),
    prOpen: fallback(prOpen, samplePullsOnly.filter((p) => p.state === 'open').length),
    prClosedUnmerged: Math.max(
      0,
      fallback(prClosed, samplePullsOnly.filter((p) => p.state === 'closed' && !p.merged_at).length) -
        fallback(prMerged, samplePullsOnly.filter((p) => p.merged_at).length),
    ),
    prMerged: fallback(prMerged, samplePullsOnly.filter((p) => p.merged_at).length),
  };
}

export async function analyzeRepository(owner: string, repo: string): Promise<RepositoryAnalysis> {
  const startedAt = Date.now();
  const counter: Counter = { n: 0 };

  const cached = analysisCache.get<RepositoryAnalysis>(`analysis:${owner}/${repo}`);
  if (cached) {
    return { ...cached, meta: { ...cached.meta, fromCache: true } };
  }

  const repoData = await call(counter, () => github.getRepo(owner, repo));
  if (!repoData) {
    throw new Error('Repository endpoint returned no data.');
  }
  const ghRepo = repoData as unknown as GhRepo;

  const [
    readme,
    languages,
    participation,
    codeFrequency,
    contributorsStats,
    contributorsList,
    issues,
    pulls,
    rawReleases,
    workflowRuns,
    rootEntries,
    githubFolderEntries,
  ] = await Promise.all([
      call(counter, () => github.getReadme(owner, repo)),
      call(counter, () => github.getLanguages(owner, repo)),
      call(counter, () => github.getParticipation(owner, repo)),
      call(counter, () => github.getCodeFrequency(owner, repo)),
      call(counter, () => github.getContributorsStats(owner, repo)),
      call(counter, () => github.getContributors(owner, repo)),
      call(counter, () => github.getIssues(owner, repo)),
      call(counter, () => github.getPulls(owner, repo)),
      call(counter, () => github.getReleases(owner, repo)),
      call(counter, () => github.getWorkflowRuns(owner, repo, ghRepo.default_branch)),
      call(counter, () => github.getRootContents(owner, repo)),
      call(counter, () => github.getGithubFolderContents(owner, repo)),
    ]);

  const overview = buildOverview(ghRepo, readme);
  const languageShare = buildLanguages(languages);
  const nowMs = Date.now();
  const { contributors, activityDataAvailable } = buildContributors(contributorsStats, contributorsList, nowMs);
  const commitActivity = buildCommitActivity(participation, codeFrequency);
  const releases = buildReleases(rawReleases);

  const counts = await fetchAccurateCounts(owner, repo, ghRepo.owner.type, counter, issues, pulls);
  const issuesStats = buildIssueStats(issues, counts.issuesOpen, counts.issuesClosed);
  const prStats = buildPullRequestStats(pulls, counts.prOpen, counts.prClosedUnmerged, counts.prMerged);

  const totalCommits = contributors.reduce((acc, c) => acc + c.totalCommits, 0);
  const topCommits = contributors[0]?.totalCommits ?? 0;
  const topShare = totalCommits > 0 ? topCommits / totalCommits : 0;

  const healthInputs: HealthInputs = {
    lastPushAt: overview.pushedAt,
    issues: { open: issuesStats.open, closed: issuesStats.closed, avgCloseDays: avgDays(issuesStats.avgCloseTimeHours) },
    pullRequests: {
      merged: prStats.merged,
      open: prStats.open,
      closed: prStats.closed,
      avgMergeDays: avgDays(prStats.avgMergeTimeHours),
    },
    contributors: {
      total: contributors.length,
      activeLast90Days: contributors.filter((c) => c.activeLast90Days).length,
      topContributorShare: topShare,
      activityDataAvailable,
    },
    releases: {
      total: releases.length,
      firstReleaseAt: releases.length ? releases[releases.length - 1].publishedAt : null,
      lastReleaseAt: releases[0]?.publishedAt ?? null,
    },
    documentation: {
      hasDescription: Boolean(overview.description),
      hasTopics: overview.topics.length > 0,
      hasLicense: Boolean(overview.license),
      hasReadme: Boolean(overview.readme?.exists),
      readmeSizeBytes: overview.readme?.sizeBytes ?? null,
    },
    createdAt: overview.createdAt,
  };

  const healthScore = computeHealthScore(healthInputs);

  const signals = buildRepoSignals({
    contributors,
    contributorStatsComplete: activityDataAvailable,
    license: overview.license,
    workflowRuns: workflowRuns?.workflow_runs ?? null,
    rootEntries: Array.isArray(rootEntries) ? rootEntries : null,
    githubFolderEntries: Array.isArray(githubFolderEntries) ? githubFolderEntries : null,
    repoUrl: overview.url,
    defaultBranch: overview.defaultBranch,
  });

  const aiContext: AiMetricsContext = {
    fullName: overview.fullName,
    description: overview.description,
    stars: overview.stars,
    forks: overview.forks,
    openIssues: overview.openIssues,
    primaryLanguage: overview.primaryLanguage,
    createdAt: overview.createdAt,
    healthScore,
    contributors: {
      total: contributors.length,
      activeLast90Days: contributors.filter((c) => c.activeLast90Days).length,
      topCommits,
      totalCommits,
    },
    commitActivity: { totalCommits: commitActivity.totalCommits, avgPerWeek: commitActivity.avgPerWeek },
    issues: { open: issuesStats.open, closed: issuesStats.closed, total: issuesStats.total, closeRate: issuesStats.closeRate, avgCloseTimeHours: issuesStats.avgCloseTimeHours },
    pullRequests: { merged: prStats.merged, open: prStats.open, closed: prStats.closed, total: prStats.total, mergeRate: prStats.mergeRate, avgMergeTimeHours: prStats.avgMergeTimeHours },
    releases: { total: releases.length, latestTag: releases[0]?.tagName ?? null, latestAt: releases[0]?.publishedAt ?? null },
    languages: languageShare.slice(0, 5).map((l) => l.name),
  };

  const aiSummary = await generateAiSummary(aiContext);

  const analysis: RepositoryAnalysis = {
    overview,
    contributors,
    languages: languageShare,
    commitActivity,
    issues: issuesStats,
    pullRequests: prStats,
    releases,
    healthScore,
    signals,
    aiSummary,
    timeline: buildTimeline(overview, releases),
    heatmap: buildHeatmap(participation),
    analyzedAt: new Date().toISOString(),
    meta: {
      fromCache: false,
      elapsedMs: Date.now() - startedAt,
      apiCalls: counter.n,
    },
  };

  analysisCache.set(`analysis:${owner}/${repo}`, analysis);
  recordAnalysisSnapshot(analysis);
  return analysis;
}

function avgDays(hours: number | null): number | null {
  return hours === null ? null : Math.round((hours / 24) * 10) / 10;
}

/** Compare two repositories, leveraging the per-repo analysis cache. */
export async function compareRepositories(
  ownerA: string,
  repoA: string,
  ownerB: string,
  repoB: string,
) {
  const [a, b] = await Promise.all([analyzeRepository(ownerA, repoA), analyzeRepository(ownerB, repoB)]);
  return { repoA: a, repoB: b };
}
