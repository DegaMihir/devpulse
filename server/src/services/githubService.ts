import { config } from '../config';
import { githubCache } from './cacheService';
import { errors } from '../utils/errors';

export interface RateLimitInfo {
  limit: number;
  remaining: number;
  resetAt: number;
}

interface RequestOptions {
  /** Allow up to `attempts` retries while GitHub is still computing stats (202/null). */
  pending?: boolean;
  attempts?: number;
  /** Error message used when the resource turns out to be missing/private. */
  notFoundMessage?: string;
  /** Extra headers merged over the defaults (e.g. preview Accept headers). */
  headers?: Record<string, string>;
}

const DEFAULT_HEADERS: Record<string, string> = {
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  'User-Agent': 'DevPulse/1.0',
};

export let lastRateLimit: RateLimitInfo | null = null;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function rateLimitFromHeaders(headers: Headers): RateLimitInfo | null {
  const limit = headers.get('x-ratelimit-limit');
  const remaining = headers.get('x-ratelimit-remaining');
  const reset = headers.get('x-ratelimit-reset');
  if (!limit || !remaining || !reset) return null;
  return {
    limit: Number(limit),
    remaining: Number(remaining),
    resetAt: Number(reset) * 1000,
  };
}

/**
 * Raw JSON fetch against the GitHub REST API.
 *
 * - Caches successful non-null responses per endpoint in the `githubCache`.
 * - Maps HTTP failures to typed `ApiError`s (404, private, rate limit, ...).
 * - Treats HTTP 202 / a `null` body as "stats are still being computed" for
 *   the /stats/* endpoints and retries with a backoff when `pending` is set.
 */
async function ghRequest<T>(path: string, options: RequestOptions = {}): Promise<T | null> {
  const cacheKey = `gh:${path}`;
  const cached = githubCache.get<T>(cacheKey);
  if (cached !== undefined) return cached;

  const attempts = options.pending ? (options.attempts ?? 4) : 1;
  let result: T | null = null;

  for (let i = 0; i < attempts; i += 1) {
    result = await fetchJsonRaw<T>(path, options);

    if (result !== null) {
      githubCache.set(cacheKey, result);
      return result;
    }

    if (i < attempts - 1) {
      await sleep(500 * (i + 1));
    }
  }

  return result;
}

async function fetchJsonRaw<T>(path: string, options: RequestOptions = {}): Promise<T | null> {
  const headers: Record<string, string> = { ...DEFAULT_HEADERS, ...options.headers };
  if (config.github.token) headers.Authorization = `Bearer ${config.github.token}`;

  let response: Response;
  try {
    response = await fetch(`${config.github.baseUrl}${path}`, { headers });
  } catch {
    throw errors.gatewayTimeout('Could not reach the GitHub API.');
  }

  lastRateLimit = rateLimitFromHeaders(response.headers);

  if (response.status === 404) {
    // GitHub returns 404 for both "missing" and "private" resources.
    throw errors.notFound(options.notFoundMessage ?? 'Repository not found or is not accessible.');
  }
  if (response.status === 401) {
    throw errors.internal('GitHub rejected the configured token.');
  }
  if (response.status === 403) {
    const remaining = response.headers.get('x-ratelimit-remaining');
    const reset = response.headers.get('x-ratelimit-reset');
    if (remaining === '0' || /rate limit/i.test(await safeText(response))) {
      throw errors.rateLimited(reset ? Number(reset) * 1000 : undefined);
    }
    // 403 without rate-limit exhaustion usually means a private resource.
    throw errors.privateRepo();
  }
  if (response.status === 202) {
    return null; // stats endpoint still computing
  }
  if (!response.ok) {
    if (response.status >= 500) throw errors.gatewayTimeout();
    throw errors.internal(`GitHub API error (HTTP ${response.status}).`);
  }

  const text = await response.text();
  if (!text || text === 'null') return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    throw errors.internal('GitHub API returned an unparseable response.');
  }
}

async function safeText(response: Response): Promise<string> {
  try {
    return await response.clone().text();
  } catch {
    return '';
  }
}

async function safeFetch<T>(path: string, options: RequestOptions = {}): Promise<T | null> {
  try {
    return await ghRequest<T>(path, options);
  } catch {
    // Individual non-critical endpoints can fail without sinking the analysis;
    // the aggregator fills in graceful fallbacks. The critical repo endpoint
    // is fetched outside of safeFetch so its errors propagate.
    return null;
  }
}

export function searchIssueCount(query: string): Promise<number | null> {
  return safeFetch<{ total_count?: number }>(
    `/search/issues?q=${encodeURIComponent(query)}&per_page=1`,
  ).then((data) => data?.total_count ?? null);
}

export function searchCommitCount(query: string): Promise<number | null> {
  return safeFetch<{ total_count?: number }>(
    `/search/commits?q=${encodeURIComponent(query)}&per_page=1`,
    { headers: { Accept: 'application/vnd.github.cloak-preview+json' } },
  ).then((data) => data?.total_count ?? null);
}

/**
 * One page (up to 100) of a user's most recent public commits, newest first, as
 * UTC ISO timestamps. GitHub reports commit times in UTC, so the author's own
 * time zone is not available here.
 */
export function searchCommitTimestamps(username: string, page: number): Promise<string[] | null> {
  const q = encodeURIComponent(`author:${username}`);
  return safeFetch<{ items?: Array<{ commit?: { author?: { date?: string } | null; committer?: { date?: string } | null } }> }>(
    `/search/commits?q=${q}&sort=author-date&order=desc&per_page=100&page=${page}`,
    { headers: { Accept: 'application/vnd.github.cloak-preview+json' } },
  ).then((data) => {
    if (!data) return null;
    return (data.items ?? [])
      .map((item) => item.commit?.author?.date ?? item.commit?.committer?.date)
      .filter((date): date is string => typeof date === 'string' && !Number.isNaN(Date.parse(date)));
  });
}

// ── Typed helpers for the specific endpoints the aggregator needs ────────────

export const github = {
  getRepo: (owner: string, repo: string) =>
    ghRequest<Record<string, unknown>>(`/repos/${owner}/${repo}`),

  getReadme: (owner: string, repo: string) =>
    safeFetch<{ size?: number; name?: string }>(`/repos/${owner}/${repo}/readme`),

  getLanguages: (owner: string, repo: string) =>
    safeFetch<Record<string, number>>(`/repos/${owner}/${repo}/languages`),

  getParticipation: (owner: string, repo: string) =>
    safeFetch<{ all: number[]; owner: number[] }>(
      `/repos/${owner}/${repo}/stats/participation`,
      { pending: true },
    ),

  getCodeFrequency: (owner: string, repo: string) =>
    safeFetch<Array<[number, number, number]>>(
      `/repos/${owner}/${repo}/stats/code_frequency`,
      { pending: true },
    ),

  getContributorsStats: (owner: string, repo: string) =>
    safeFetch<
      Array<{
        author: { login: string; avatar_url: string };
        total: number;
        weeks: Array<{ w: number; a: number; d: number; c: number }>;
      }>
    >(`/repos/${owner}/${repo}/stats/contributors`, { pending: true }),

  getContributors: (owner: string, repo: string) =>
    safeFetch<Array<{ login: string; avatar_url: string; contributions: number }>>(
      `/repos/${owner}/${repo}/contributors?per_page=30&anon=true`,
    ),

  getIssues: (owner: string, repo: string) =>
    safeFetch<
      Array<{ number: number; state: string; created_at: string; closed_at: string | null; pull_request?: unknown }>
    >(`/repos/${owner}/${repo}/issues?state=all&per_page=100&sort=created&direction=desc`),

  getPulls: (owner: string, repo: string) =>
    safeFetch<
      Array<{ number: number; state: string; created_at: string; closed_at: string | null; merged_at: string | null }>
    >(`/repos/${owner}/${repo}/pulls?state=all&per_page=100&sort=created&direction=desc`),

  getReleases: (owner: string, repo: string) =>
    safeFetch<
      Array<{
        tag_name: string;
        name: string | null;
        published_at: string | null;
        html_url: string;
        prerelease: boolean;
        draft: boolean;
        author: { login: string } | null;
        body: string | null;
      }>
    >(`/repos/${owner}/${repo}/releases?per_page=50`),

  /** Latest completed GitHub Actions runs on one branch, newest first. */
  getWorkflowRuns: (owner: string, repo: string, branch: string) =>
    safeFetch<{
      workflow_runs?: Array<{
        conclusion: string | null;
        status: string | null;
        created_at: string;
        html_url: string;
        name: string | null;
      }>;
    }>(
      `/repos/${owner}/${repo}/actions/runs?status=completed&per_page=20&branch=${encodeURIComponent(branch)}`,
    ),

  /** Top-level file listing of the repo (used to spot SECURITY.md, Renovate config, ...). */
  getRootContents: (owner: string, repo: string) =>
    safeFetch<Array<{ name: string; type: string; html_url?: string }>>(`/repos/${owner}/${repo}/contents`),

  /** Listing of the .github folder (SECURITY.md, dependabot.yml, workflows). Null if absent. */
  getGithubFolderContents: (owner: string, repo: string) =>
    safeFetch<Array<{ name: string; type: string; html_url?: string }>>(`/repos/${owner}/${repo}/contents/.github`),

  // ── Developer profile endpoints ─────────────────────────────────────────────

  getUser: (username: string) =>
    ghRequest<Record<string, unknown>>(`/users/${username}`, {
      notFoundMessage: 'GitHub user not found or the account is not accessible.',
    }),

  getUserRepos: (username: string) =>
    safeFetch<Record<string, unknown>[]>(`/users/${username}/repos?per_page=100&sort=pushed&type=owner`),

  getLatestReleases: (owner: string, repo: string) =>
    safeFetch<
      Array<{ tag_name: string; published_at: string | null; html_url: string }>
    >(`/repos/${owner}/${repo}/releases?per_page=1`),
};
