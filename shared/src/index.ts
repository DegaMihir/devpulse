/**
 * @devpulse/shared
 *
 * The single source of truth for the DevPulse API contract.
 * Both the Express backend (server/) and the React frontend (client/)
 * import these types so the JSON wire format can never drift apart.
 */

export type HealthLabel = 'Excellent' | 'Good' | 'Fair' | 'Needs Attention';

/** Who wrote a summary: a hosted model, the local Ollama model, or the rule-based fallback. */
export type AiOrigin = 'gemini' | 'anthropic' | 'ollama' | 'fallback';

const AI_ORIGIN_NAMES: Record<Exclude<AiOrigin, 'fallback'>, string> = {
  gemini: 'Gemini',
  anthropic: 'Claude',
  ollama: 'Ollama',
};

/** Short human label for a summary's source, e.g. "Claude claude-haiku-5-5" or "Rule-based fallback". */
export function describeAiOrigin(summary: { generatedBy: AiOrigin; model: string | null }): string {
  if (summary.generatedBy === 'fallback') return 'Rule-based fallback';
  return `${AI_ORIGIN_NAMES[summary.generatedBy]} ${summary.model ?? ''}`.trim();
}

export type ApiErrorCode =
  | 'VALIDATION'
  | 'NOT_FOUND'
  | 'RATE_LIMITED'
  | 'PRIVATE'
  | 'INTERNAL'
  | 'GATEWAY_TIMEOUT';

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
    /** Optional structured detail (e.g. rate-limit reset epoch seconds). */
    details?: unknown;
  };
}

export interface ApiMeta {
  /** Whether this response was served from the backend cache. */
  fromCache: boolean;
  /** Total server-side processing time in milliseconds. */
  elapsedMs: number;
  /** Number of outbound GitHub API calls made to build this response. */
  apiCalls: number;
}

export interface RepositoryLicense {
  key: string;
  name: string;
  spdxId: string | null;
  url: string | null;
}

export interface ReadmeInfo {
  exists: boolean;
  sizeBytes: number | null;
  /** README is non-trivial (heuristic: enough content to be genuinely useful). */
  substantive: boolean;
}

export interface RepositoryOverview {
  owner: string;
  ownerType: 'User' | 'Organization' | string;
  ownerAvatarUrl: string;
  name: string;
  fullName: string;
  description: string | null;
  homepageUrl: string | null;
  url: string;
  defaultBranch: string;
  license: RepositoryLicense | null;
  isArchived: boolean;
  isFork: boolean;
  isPrivate: boolean;
  isTemplate: boolean;
  hasIssues: boolean;
  createdAt: string;
  updatedAt: string;
  pushedAt: string;
  stars: number;
  forks: number;
  watchers: number;
  openIssues: number;
  primaryLanguage: string | null;
  topics: string[];
  size: number;
  readme: ReadmeInfo | null;
}

export interface ContributorActivity {
  login: string;
  avatarUrl: string;
  /** Total commits attributed to this contributor (from stats or list endpoint). */
  totalCommits: number;
  /** ISO date of the most recent contribution, if known. */
  lastContributionAt: string | null;
  /** True when the contributor pushed within the last 90 days. */
  activeLast90Days: boolean;
  /** Weekly commit counts (oldest -> newest). May be empty when stats unavailable. */
  weeks: number[];
}

export interface LanguageShare {
  name: string;
  bytes: number;
  percentage: number;
}

export interface WeeklyCommitPoint {
  weekStart: string;
  weekEnd: string;
  commits: number;
  additions: number;
  deletions: number;
}

export interface IssueStats {
  open: number;
  closed: number;
  total: number;
  /** closed / total, 0..1 */
  closeRate: number;
  /** Average time from open to close, in hours. null when there is no data. */
  avgCloseTimeHours: number | null;
  /** Opened vs closed counts for the trailing 12 weeks (derived from the sample). */
  recentTrend: { weekStart: string; opened: number; closed: number }[];
}

export interface PullRequestStats {
  merged: number;
  open: number;
  closed: number;
  total: number;
  /** merged / total, 0..1 */
  mergeRate: number;
  /** Average time from open to merge, in hours. null when there is no data. */
  avgMergeTimeHours: number | null;
}

export interface Release {
  tagName: string;
  name: string | null;
  publishedAt: string | null;
  url: string;
  isPrerelease: boolean;
  isDraft: boolean;
  author: string;
  bodyLength: number;
}

export interface HealthComponent {
  /** Stable machine key, e.g. "recency". */
  key: string;
  /** Human readable name, e.g. "Commit recency". */
  label: string;
  /** Weight applied to this component (0..1). Sums to 1 across all components. */
  weight: number;
  /** Raw component score 0..100. */
  score: number;
  /** Weighted contribution (score * weight) to the final health score. */
  contribution: number;
  /** One-sentence explanation of why this sub-score is what it is. */
  detail: string;
}

export interface HealthScore {
  /** Final weighted score, 0..100. */
  score: number;
  label: HealthLabel;
  /** 1..5 stars. */
  stars: number;
  components: HealthComponent[];
  /** Short generated explanation tying the headline number to the inputs. */
  summary: string;
}

export interface AiSummary {
  /** 2-4 sentence plain-English overview. */
  summary: string;
  /** 3-5 strengths. */
  strengths: string[];
  /** 2-4 weaknesses / risk areas. */
  weaknesses: string[];
  /** One-line recommendation. */
  recommendation: string;
  generatedBy: AiOrigin;
  model: string | null;
}

export interface TimelineEvent {
  date: string;
  title: string;
  description: string;
  kind: 'created' | 'release' | 'milestone';
}

export interface HeatmapDay {
  date: string;
  count: number;
}

export interface HeatmapWeek {
  weekStart: string;
  total: number;
  days: HeatmapDay[];
}

export interface CommitActivity {
  weeks: WeeklyCommitPoint[];
  totalCommits: number;
  avgPerWeek: number;
}

/** How a single risk/trust signal reads: good, worth watching, a risk, or not enough data. */
export type SignalStatus = 'good' | 'warn' | 'bad' | 'unknown';

/** One plain-language check shown on the "Risk and trust signals" card. */
export interface RepoSignal {
  /** Stable machine key, e.g. "bus-factor". */
  key: string;
  label: string;
  status: SignalStatus;
  /** Short headline value, e.g. "3 people" or "Passing". */
  value: string;
  /** One or two sentences explaining what was found and why it matters. */
  detail: string;
  /** Optional link to the evidence (a license page, a workflow run, a file). */
  url: string | null;
}

export interface RepositoryAnalysis {
  overview: RepositoryOverview;
  contributors: ContributorActivity[];
  languages: LanguageShare[];
  commitActivity: CommitActivity;
  issues: IssueStats;
  pullRequests: PullRequestStats;
  releases: Release[];
  healthScore: HealthScore;
  /** Extra risk/trust checks. They explain the picture but do not change the score. */
  signals: RepoSignal[];
  aiSummary: AiSummary;
  timeline: TimelineEvent[];
  heatmap: HeatmapWeek[];
  analyzedAt: string;
  meta: ApiMeta;
}

export interface CompareResponse {
  repoA: RepositoryAnalysis;
  repoB: RepositoryAnalysis;
}

/** One saved health snapshot of a repository at a point in time. */
export interface HealthHistoryPoint {
  takenAt: string;
  score: number;
  label: HealthLabel;
  stars: number;
  forks: number;
  openIssues: number;
  contributors: number;
  commitsPerWeek: number;
}

/** Saved health snapshots for a repository, oldest first. */
export interface HealthHistory {
  repo: string;
  /** False when history storage is disabled or unsupported on this server. */
  available: boolean;
  points: HealthHistoryPoint[];
}

/** Everything the AI summary prompt needs, derived from metrics (no raw dumps). */
export interface AiMetricsContext {
  fullName: string;
  description: string | null;
  stars: number;
  forks: number;
  openIssues: number;
  primaryLanguage: string | null;
  createdAt: string;
  healthScore: HealthScore;
  contributors: {
    total: number;
    activeLast90Days: number;
    topCommits: number;
    totalCommits: number;
  };
  commitActivity: { totalCommits: number; avgPerWeek: number };
  issues: Pick<IssueStats, 'open' | 'closed' | 'total' | 'closeRate' | 'avgCloseTimeHours'>;
  pullRequests: Pick<PullRequestStats, 'merged' | 'open' | 'closed' | 'total' | 'mergeRate' | 'avgMergeTimeHours'>;
  releases: { total: number; latestTag: string | null; latestAt: string | null };
  languages: string[];
}

// ── Developer Profile (analyze a GitHub user's public work, not one repo) ─────

/** Broad engineering areas inferred from a developer's public repos. */
export type EngineeringArea =
  | 'Frontend'
  | 'Backend'
  | 'Mobile'
  | 'DevOps'
  | 'AI/ML'
  | 'Data'
  | 'Security'
  | 'Full-Stack';

export interface EngineeringAreaShare {
  name: EngineeringArea | string;
  /** Share 0..100 of the developer's inferred public-activity weight. */
  percentage: number;
  /** Example language/topic signals that produced this area. */
  signals: string[];
}

export interface TechShare {
  name: string;
  /** Number of public repos that exhibit this technology. */
  count: number;
  /** Share of repos (0..100) exhibiting this technology. */
  percentage: number;
}

export interface DeveloperRepoSummary {
  name: string;
  fullName: string;
  description: string | null;
  url: string;
  language: string | null;
  stars: number;
  forks: number;
  topics: string[];
  pushedAt: string | null;
  isFork: boolean;
  /** Composite relevance score 0..100 (stars + recency). */
  relevance: number;
}

export interface DeveloperRecentActivity {
  /** Repos with the most recent pushes. */
  updatedRepos: DeveloperRepoSummary[];
  /** Public commits in the trailing 12 months, if GitHub search returned a count. */
  commitsLastYear: number | null;
  /** Public pull requests in the trailing 12 months, if GitHub search returned a count. */
  pullRequestsLastYear: number | null;
  /** Latest release of the developer's most-starred public repos. */
  releases: { repo: string; tagName: string | null; publishedAt: string | null; url: string }[];
}

export interface DeveloperAiSummary {
  /** 2-4 sentence plain-English read on their engineering focus (public activity only). */
  summary: string;
  /** 3-5 short inferred focus areas. */
  focus: string[];
  generatedBy: AiOrigin;
  model: string | null;
}

export interface DeveloperProfile {
  username: string;
  name: string | null;
  avatarUrl: string;
  bio: string | null;
  company: string | null;
  location: string | null;
  blogUrl: string | null;
  twitterUsername: string | null;
  profileUrl: string;
  createdAt: string;
  followers: number;
  following: number;
  publicRepoCount: number;
  /** Sum of stars across all their public repos. */
  totalStars: number;
  /** Inferred from public activity — clearly not a verified skill rating. */
  engineeringProfile: EngineeringAreaShare[];
  languages: TechShare[];
  frameworks: TechShare[];
  topRepositories: DeveloperRepoSummary[];
  recentActivity: DeveloperRecentActivity;
  /**
   * UTC timestamps (ISO 8601, newest first) of up to ~200 of their latest
   * public commits. GitHub gives UTC only, so the browser converts them to a
   * chosen time zone. Empty when GitHub search was unavailable.
   */
  commitTimestamps: string[];
  aiSummary: DeveloperAiSummary;
  analyzedAt: string;
  meta: ApiMeta;
}

/** Digest of a developer's public activity for the AI summary prompt. */
export interface DeveloperAiContext {
  username: string;
  name: string | null;
  bio: string | null;
  followers: number;
  publicRepoCount: number;
  totalStars: number;
  languages: string[];
  frameworks: string[];
  engineeringProfile: string[];
  topRepos: { fullName: string; stars: number; language: string | null }[];
  recentActivity: { commitsLastYear: number | null; pullRequestsLastYear: number | null; recentlyActiveRepos: number };
}
