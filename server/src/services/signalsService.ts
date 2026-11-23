import type { ContributorActivity, RepoSignal, RepositoryLicense } from '@devpulse/shared';

/**
 * Plain-language "risk and trust" checks for a repository.
 *
 * Pure functions over data DevPulse already fetches (plus three small extra
 * GitHub lookups). They explain the health picture; they do NOT change the
 * 0–100 health score.
 */

export interface WorkflowRun {
  conclusion: string | null;
  status?: string | null;
  created_at: string;
  html_url: string;
  name?: string | null;
}

export interface DirEntry {
  name: string;
  type: string;
  html_url?: string;
}

export interface SignalInputs {
  contributors: ContributorActivity[];
  /** False when GitHub only gave the capped contributor list (not full stats). */
  contributorStatsComplete: boolean;
  license: RepositoryLicense | null;
  /** Completed Actions runs on the default branch, newest first. Null = lookup failed. */
  workflowRuns: WorkflowRun[] | null;
  /** Repo root listing. Null = lookup failed. */
  rootEntries: DirEntry[] | null;
  /** `.github` folder listing. Null = missing or lookup failed. */
  githubFolderEntries: DirEntry[] | null;
  repoUrl: string;
  defaultBranch: string;
}

const pct = (n: number) => `${Math.round(n * 100)}%`;

// ── Bus factor ────────────────────────────────────────────────────────────────

/** Fewest people whose commits add up to at least half of all commits. */
export function computeBusFactor(contributors: ContributorActivity[]): {
  busFactor: number;
  topShare: number;
  topLogin: string;
  total: number;
} | null {
  const sorted = [...contributors].filter((c) => c.totalCommits > 0).sort((a, b) => b.totalCommits - a.totalCommits);
  const total = sorted.reduce((acc, c) => acc + c.totalCommits, 0);
  if (sorted.length === 0 || total === 0) return null;

  let running = 0;
  let busFactor = 0;
  for (const c of sorted) {
    running += c.totalCommits;
    busFactor += 1;
    if (running >= total / 2) break;
  }
  return { busFactor, topShare: sorted[0].totalCommits / total, topLogin: sorted[0].login, total };
}

export function busFactorSignal(contributors: ContributorActivity[], statsComplete: boolean): RepoSignal {
  const base = { key: 'bus-factor', label: 'Bus factor', url: null as string | null };
  const result = computeBusFactor(contributors);
  if (!result) {
    return { ...base, status: 'unknown', value: 'Unknown', detail: 'GitHub did not return enough contributor data to work this out.' };
  }

  const { busFactor, topShare, topLogin, total } = result;
  const people = `${busFactor} ${busFactor === 1 ? 'person' : 'people'}`;
  const partial = statsComplete ? '' : ' Based on the top contributors only, so it may be a little off.';

  if (busFactor === 1) {
    return {
      ...base,
      status: 'bad',
      value: people,
      detail: `@${topLogin} wrote ${pct(topShare)} of the ${total.toLocaleString()} commits. If they step away, the project could stall.${partial}`,
    };
  }
  if (busFactor === 2) {
    return {
      ...base,
      status: 'warn',
      value: people,
      detail: `Half of the work comes from just 2 people. A small team carries the project.${partial}`,
    };
  }
  return {
    ...base,
    status: 'good',
    value: people,
    detail: `It takes ${busFactor} people to cover half of the commits, so the work is spread across a healthy group.${partial}`,
  };
}

// ── License ───────────────────────────────────────────────────────────────────

export function licenseSignal(license: RepositoryLicense | null): RepoSignal {
  const base = { key: 'license', label: 'License' };
  if (!license) {
    return {
      ...base,
      status: 'bad',
      value: 'None',
      detail: 'No license found. By default, others have no legal permission to reuse or copy this code.',
      url: null,
    };
  }
  if (!license.spdxId || license.spdxId === 'NOASSERTION') {
    return {
      ...base,
      status: 'warn',
      value: license.name,
      detail: 'A custom or unrecognised license. Read it before using this code.',
      url: license.url,
    };
  }
  return {
    ...base,
    status: 'good',
    value: license.spdxId,
    detail: `Released under ${license.name}, so the terms for reuse are clear.`,
    url: license.url,
  };
}

// ── CI status ─────────────────────────────────────────────────────────────────

const PASS = new Set(['success']);
const FAIL = new Set(['failure', 'timed_out', 'startup_failure']);

export function ciSignal(runs: WorkflowRun[] | null): RepoSignal {
  const base = { key: 'ci', label: 'Automated tests (CI)' };
  const decisive = (runs ?? []).filter((r) => r.conclusion && (PASS.has(r.conclusion) || FAIL.has(r.conclusion)));

  if (decisive.length === 0) {
    return {
      ...base,
      status: 'unknown',
      value: 'No runs found',
      detail: 'No completed GitHub Actions runs on the default branch. The project may use another CI tool, or none.',
      url: null,
    };
  }

  const latest = decisive[0];
  const passed = decisive.filter((r) => PASS.has(r.conclusion as string)).length;
  const rate = passed / decisive.length;
  const latestPassed = PASS.has(latest.conclusion as string);
  const summary = `${pct(rate)} of the last ${decisive.length} runs passed.`;

  if (latestPassed && rate >= 0.8) {
    return { ...base, status: 'good', value: 'Passing', detail: `The latest run passed. ${summary}`, url: latest.html_url };
  }
  if (latestPassed) {
    return { ...base, status: 'warn', value: 'Passing, but flaky', detail: `The latest run passed, but ${summary}`, url: latest.html_url };
  }
  return {
    ...base,
    status: rate < 0.5 ? 'bad' : 'warn',
    value: 'Failing',
    detail: `The latest run failed. ${summary}`,
    url: latest.html_url,
  };
}

// ── Security policy and dependency updates ────────────────────────────────────

const lower = (entries: DirEntry[]) => entries.map((e) => ({ ...e, lname: e.name.toLowerCase() }));

export function securityPolicySignal(
  rootEntries: DirEntry[] | null,
  githubFolderEntries: DirEntry[] | null,
  repoUrl: string,
  defaultBranch: string,
): RepoSignal {
  const base = { key: 'security-policy', label: 'Security policy' };
  if (rootEntries === null && githubFolderEntries === null) {
    return { ...base, status: 'unknown', value: 'Unknown', detail: 'The repository files could not be read.', url: null };
  }

  const candidates = [...lower(rootEntries ?? []), ...lower(githubFolderEntries ?? [])];
  const found = candidates.find((e) => e.type === 'file' && /^security\.(md|rst|txt)$/.test(e.lname));
  if (found) {
    return {
      ...base,
      status: 'good',
      value: 'Found',
      detail: 'A SECURITY.md explains how to report a vulnerability privately.',
      url: found.html_url ?? `${repoUrl}/blob/${defaultBranch}/${found.name}`,
    };
  }
  return {
    ...base,
    status: 'warn',
    value: 'Not found',
    detail: 'No SECURITY.md in the repo root or .github folder. It may be inherited from the organisation, which this check cannot see.',
    url: null,
  };
}

const DEPENDABOT_FILES = new Set(['dependabot.yml', 'dependabot.yaml']);
const RENOVATE_FILES = new Set(['renovate.json', 'renovate.json5', '.renovaterc', '.renovaterc.json']);

export function dependencyUpdatesSignal(
  rootEntries: DirEntry[] | null,
  githubFolderEntries: DirEntry[] | null,
): RepoSignal {
  const base = { key: 'dependency-updates', label: 'Dependency updates' };
  const root = lower(rootEntries ?? []);
  const hasGithubDir = root.some((e) => e.lname === '.github' && e.type === 'dir');

  // The .github listing failing while the folder exists means we can't tell.
  if (rootEntries === null || (githubFolderEntries === null && hasGithubDir)) {
    return { ...base, status: 'unknown', value: 'Unknown', detail: 'The repository files could not be read.', url: null };
  }

  const github = lower(githubFolderEntries ?? []);
  const dependabot = github.find((e) => DEPENDABOT_FILES.has(e.lname));
  if (dependabot) {
    return {
      ...base,
      status: 'good',
      value: 'Dependabot',
      detail: 'Automatic update pull requests are set up, so old libraries get flagged.',
      url: dependabot.html_url ?? null,
    };
  }
  const renovate = [...root, ...github].find((e) => RENOVATE_FILES.has(e.lname));
  if (renovate) {
    return {
      ...base,
      status: 'good',
      value: 'Renovate',
      detail: 'Automatic update pull requests are set up, so old libraries get flagged.',
      url: renovate.html_url ?? null,
    };
  }
  return {
    ...base,
    status: 'warn',
    value: 'Not set up',
    detail: 'No Dependabot or Renovate config found, so outdated libraries may go unnoticed.',
    url: null,
  };
}

// ── All signals ───────────────────────────────────────────────────────────────

export function buildRepoSignals(input: SignalInputs): RepoSignal[] {
  return [
    busFactorSignal(input.contributors, input.contributorStatsComplete),
    licenseSignal(input.license),
    ciSignal(input.workflowRuns),
    securityPolicySignal(input.rootEntries, input.githubFolderEntries, input.repoUrl, input.defaultBranch),
    dependencyUpdatesSignal(input.rootEntries, input.githubFolderEntries),
  ];
}
