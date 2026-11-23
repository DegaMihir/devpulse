import type {
  DeveloperAiContext,
  DeveloperProfile,
  DeveloperRecentActivity,
  DeveloperRepoSummary,
  EngineeringArea,
  EngineeringAreaShare,
  TechShare,
} from '@devpulse/shared';
import { github, searchCommitCount, searchCommitTimestamps, searchIssueCount } from './githubService';
import { analysisCache } from './cacheService';
import { generateDeveloperAiSummary } from './aiSummaryService';
import type { GhUser } from '../types/github';

/**
 * Developer profile analysis.
 *
 * Builds a "developer profile" from a GitHub user's PUBLIC repos only. The
 * engineering areas, languages and frameworks are heuristic inferences from
 * repo languages + topics — they are NOT a verified skill assessment, and the
 * UI must say so.
 *
 * API call budget (~7): user, repos (100), 2 search counts (best-effort),
 * 3 release lookups (best-effort).
 */

interface RawRepo {
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  language: string | null;
  topics?: string[];
  size: number;
  pushed_at: string | null;
  fork: boolean;
  stargazers_count: number;
  forks_count: number;
  owner: { login: string };
}

interface Counter {
  n: number;
}

function call<T>(counter: Counter, fn: () => Promise<T | null>): Promise<T | null> {
  counter.n += 1;
  return fn();
}

const AREA_KEYWORDS: Record<EngineeringArea, string[]> = {
  Frontend: [
    'javascript',
    'typescript',
    'html',
    'css',
    'scss',
    'sass',
    'react',
    'vue',
    'angular',
    'svelte',
    'preact',
    'solidjs',
    'lit',
    'nextjs',
    'next.js',
    'nuxt',
    'gatsby',
    'remix',
    'astro',
    'vite',
    'tailwind',
    'tailwindcss',
    'bootstrap',
    'mui',
    'material-ui',
    'chakra-ui',
    'ant-design',
    'redux',
    'zustand',
    'react-query',
    'swr',
    'webpack',
    'esbuild',
    'rollup',
    'frontend',
    'front-end',
    'spa',
    'ui',
    'uikit',
  ],
  Backend: [
    'nodejs',
    'node.js',
    'express',
    'expressjs',
    'nest',
    'nestjs',
    'fastify',
    'koa',
    'python',
    'django',
    'flask',
    'fastapi',
    'ruby',
    'rails',
    'laravel',
    'php',
    'java',
    'spring',
    'spring-boot',
    'go',
    'golang',
    'rust',
    'c#',
    'csharp',
    'dotnet',
    'graphql',
    'grpc',
    'api',
    'rest',
    'rest-api',
    'backend',
    'back-end',
    'microservices',
    'rpc',
    'socket.io',
    'websockets',
    'postgres',
    'postgresql',
    'mysql',
    'mongodb',
    'redis',
    'sqlite',
    'prisma',
    'sequelize',
    'typeorm',
    'drizzle',
  ],
  Mobile: [
    'react-native',
    'reactnative',
    'flutter',
    'kotlin',
    'swift',
    'swiftui',
    'android',
    'ios',
    'expo',
    'ionic',
    'capacitor',
    'xamarin',
    'dart',
    'mobile',
    'jetpack',
    'objective-c',
    'objectivec',
  ],
  DevOps: [
    'docker',
    'kubernetes',
    'k8s',
    'terraform',
    'ansible',
    'puppet',
    'helm',
    'prometheus',
    'grafana',
    'jenkins',
    'github-actions',
    'actions',
    'ci',
    'cd',
    'ci/cd',
    'devops',
    'infrastructure',
    'infra',
    'aws',
    'azure',
    'gcp',
    'google-cloud',
    'serverless',
    'nginx',
    'linux',
    'bash',
    'shell',
    'powershell',
    'observability',
    'sre',
    'opentelemetry',
  ],
  'AI/ML': [
    'python',
    'tensorflow',
    'pytorch',
    'keras',
    'scikit-learn',
    'sklearn',
    'onnx',
    'openai',
    'langchain',
    'llm',
    'llms',
    'llama',
    'transformer',
    'transformers',
    'huggingface',
    'machine-learning',
    'deep-learning',
    'neural',
    'nlp',
    'computer-vision',
    'ai',
    'ml',
    'mcp',
    'rag',
    'fine-tuning',
    'stable-diffusion',
    'whisper',
    'gpt',
    'agent',
    'agents',
    'reinforcement-learning',
  ],
  Data: [
    'pandas',
    'numpy',
    'polars',
    'dask',
    'spark',
    'apache-spark',
    'hadoop',
    'kafka',
    'airflow',
    'data-engineering',
    'etl',
    'data-science',
    'data',
    'big-data',
    'sql',
    'duckdb',
    'clickhouse',
    'databricks',
    'redshift',
    'snowflake',
    'elasticsearch',
    'opensearch',
    'logstash',
    'data-analysis',
    'data-visualization',
    'dbt',
    'jupyter',
  ],
  Security: [
    'security',
    'cybersecurity',
    'penetration-testing',
    'pentest',
    'vulnerability',
    'vulnerabilities',
    'cryptography',
    'ctf',
    'malware',
    'reverse-engineering',
    'exploit',
    'fuzzing',
    'sast',
    'dast',
    'hashcat',
    'nmap',
    'wireshark',
    'zero-day',
  ],
  'Full-Stack': [
    'fullstack',
    'full-stack',
    'mern',
    'mevn',
    'jamstack',
    'pern',
    'webapp',
    'web-app',
    'website',
  ],
};

const FRAMEWORK_TOPICS = new Set([
  'react',
  'reactjs',
  'react-native',
  'reactnative',
  'nextjs',
  'next.js',
  'vue',
  'vuejs',
  'nuxt',
  'nuxtjs',
  'angular',
  'svelte',
  'sveltekit',
  'preact',
  'solidjs',
  'astro',
  'gatsby',
  'remix',
  'vite',
  'tailwindcss',
  'tailwind',
  'bootstrap',
  'mui',
  'material-ui',
  'chakra-ui',
  'ant-design',
  'shadcn',
  'redux',
  'zustand',
  'react-query',
  'tanstack-query',
  'django',
  'flask',
  'fastapi',
  'rails',
  'ruby-on-rails',
  'laravel',
  'symfony',
  'express',
  'expressjs',
  'nestjs',
  'fastify',
  'koa',
  'spring',
  'spring-boot',
  'springboot',
  'dotnet',
  '.net',
  'asp.net',
  'flutter',
  'expo',
  'ionic',
  'capacitor',
  'android',
  'ios',
  'tensorflow',
  'pytorch',
  'keras',
  'scikit-learn',
  'langchain',
  'huggingface',
  'docker',
  'kubernetes',
  'terraform',
  'ansible',
  'prometheus',
  'grafana',
  'kafka',
  'apache-kafka',
  'spark',
  'apache-spark',
  'airflow',
  'graphql',
  'apollo',
  'graphql-server',
  'prisma',
  'sequelize',
  'typeorm',
  'drizzle',
  'mongodb',
  'postgresql',
  'postgres',
  'mysql',
  'redis',
  'sqlite',
  'elasticsearch',
  'supabase',
  'firebase',
  'jest',
  'vitest',
  'cypress',
  'playwright',
  'pytest',
  'opencv',
]);

function repoWeight(repo: RawRepo): number {
  return 1 + Math.log10(1 + repo.size) + Math.log10(1 + repo.stargazers_count);
}

/**
 * Attributes each repo's weight across the engineering areas its languages
 * and topics match. Repos with no recognizable signals are ignored, so the
 * percentages reflect the developer's *recognizable* public activity.
 */
function inferEngineeringProfile(repos: RawRepo[]): EngineeringAreaShare[] {
  const areas = Object.keys(AREA_KEYWORDS) as EngineeringArea[];
  const weights: Record<string, number> = {};
  const signals: Record<string, Set<string>> = {};

  for (const repo of repos) {
    const terms = [repo.language, ...(repo.topics ?? [])]
      .filter((t): t is string => Boolean(t))
      .map((t) => t.toLowerCase());
    if (terms.length === 0) continue;

    const hits: Record<string, string[]> = {};
    for (const area of areas) {
      const matched = terms.filter((t) => AREA_KEYWORDS[area].includes(t));
      if (matched.length > 0) hits[area] = matched;
    }
    const totalHits = Object.values(hits).reduce((acc, list) => acc + list.length, 0);
    if (totalHits === 0) continue;

    const w = repoWeight(repo);
    for (const [area, matched] of Object.entries(hits)) {
      weights[area] = (weights[area] ?? 0) + (w * matched.length) / totalHits;
      (signals[area] ??= new Set<string>());
      for (const term of matched) signals[area].add(term);
    }
  }

  const total = Object.values(weights).reduce((acc, w) => acc + w, 0);
  if (total === 0) return [];

  return (Object.entries(weights) as Array<[EngineeringArea, number]>)
    .sort((a, b) => b[1] - a[1])
    .map(([name, w]) => ({
      name,
      percentage: Math.round((w / total) * 1000) / 10,
      signals: Array.from(signals[name] ?? []).slice(0, 4),
    }));
}

function buildLanguageShares(repos: RawRepo[]): TechShare[] {
  const counts = new Map<string, number>();
  let withLanguage = 0;
  for (const repo of repos) {
    if (!repo.language) continue;
    counts.set(repo.language, (counts.get(repo.language) ?? 0) + 1);
    withLanguage += 1;
  }
  if (withLanguage === 0) return [];
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([name, count]) => ({ name, count, percentage: Math.round((count / withLanguage) * 1000) / 10 }));
}

function buildFrameworkShares(repos: RawRepo[]): TechShare[] {
  const counts = new Map<string, number>();
  for (const repo of repos) {
    const matched = (repo.topics ?? []).filter((t) => FRAMEWORK_TOPICS.has(t.toLowerCase()));
    for (const topic of matched) {
      counts.set(topic, (counts.get(topic) ?? 0) + 1);
    }
  }
  if (counts.size === 0) return [];
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([name, count]) => ({ name, count, percentage: Math.round((count / repos.length) * 1000) / 10 }));
}

function toRepoSummary(repo: RawRepo, relevance: number): DeveloperRepoSummary {
  return {
    name: repo.name,
    fullName: repo.full_name,
    description: repo.description,
    url: repo.html_url,
    language: repo.language,
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    topics: repo.topics ?? [],
    pushedAt: repo.pushed_at,
    isFork: repo.fork,
    relevance,
  };
}

function recencyScore(pushedAt: string | null): number {
  if (!pushedAt) return 0;
  const days = Math.max(0, (Date.now() - new Date(pushedAt).getTime()) / 86_400_000);
  return Math.max(0, 1 - days / 365);
}

function buildTopRepositories(repos: RawRepo[], limit = 8): DeveloperRepoSummary[] {
  if (repos.length === 0) return [];
  const maxStars = Math.max(...repos.map((r) => r.stargazers_count), 1);
  return [...repos]
    .map((repo) => {
      const starsScore = Math.log10(1 + repo.stargazers_count) / Math.log10(1 + maxStars);
      const relevance = Math.round(100 * (0.7 * starsScore + 0.3 * recencyScore(repo.pushed_at)));
      return { repo, relevance };
    })
    .sort((a, b) => b.relevance - a.relevance || b.repo.stargazers_count - a.repo.stargazers_count)
    .slice(0, limit)
    .map(({ repo, relevance }) => toRepoSummary(repo, relevance));
}

function buildRecentActivity(repos: RawRepo[]): DeveloperRecentActivity {
  const updatedRepos = [...repos]
    .filter((r) => r.pushed_at)
    .sort((a, b) => new Date(b.pushed_at as string).getTime() - new Date(a.pushed_at as string).getTime())
    .slice(0, 5)
    .map((r) => toRepoSummary(r, Math.round(100 * recencyScore(r.pushed_at))));

  return {
    updatedRepos,
    commitsLastYear: null,
    pullRequestsLastYear: null,
    releases: [],
  };
}

const COMMIT_TIME_PAGES = 2;
const COMMITS_PER_PAGE = 100;

/**
 * Timestamps (UTC, newest first) of the developer's latest public commits, up
 * to ~200. Best-effort: returns whatever was fetched, or [] if GitHub search
 * is unavailable or rate limited.
 */
async function fetchCommitTimestamps(username: string, counter: Counter): Promise<string[]> {
  const timestamps: string[] = [];
  for (let page = 1; page <= COMMIT_TIME_PAGES; page += 1) {
    const batch = await call(counter, () => searchCommitTimestamps(username, page));
    if (!batch) break;
    timestamps.push(...batch);
    if (batch.length < COMMITS_PER_PAGE) break;
  }
  return timestamps;
}

function oneYearAgo(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 1);
  return d.toISOString().slice(0, 10);
}

export async function analyzeDeveloper(username: string): Promise<DeveloperProfile> {
  const startedAt = Date.now();
  const counter: Counter = { n: 0 };

  const cached = analysisCache.get<DeveloperProfile>(`developer:${username}`);
  if (cached) {
    return { ...cached, meta: { ...cached.meta, fromCache: true } };
  }

  const userData = await call(counter, () => github.getUser(username));
  if (!userData) throw new Error('User endpoint returned no data.');
  const user = userData as unknown as GhUser;

  const rawRepos = await call(counter, () => github.getUserRepos(username));
  const repos = (rawRepos ?? []) as unknown as RawRepo[];

  const sinceDate = oneYearAgo();
  const [commitsLastYear, pullRequestsLastYear, commitTimestamps] = await Promise.all([
    call(counter, () => searchCommitCount(`author:${username} committer-date:>=${sinceDate}`)),
    call(counter, () => searchIssueCount(`author:${username} is:pr created:>=${sinceDate}`)),
    fetchCommitTimestamps(username, counter),
  ]);

  const topByStars = [...repos].sort((a, b) => b.stargazers_count - a.stargazers_count).slice(0, 3);
  const releases = (
    await Promise.all(
      topByStars.map(async (repo) => {
        const latest = await call(counter, () => github.getLatestReleases(repo.owner.login, repo.name));
        const first = (latest ?? [])[0];
        if (!first) return null;
        return {
          repo: repo.full_name,
          tagName: first.tag_name,
          publishedAt: first.published_at,
          url: first.html_url,
        };
      }),
    )
  ).filter((r): r is NonNullable<typeof r> => r !== null);

  const engineeringProfile = inferEngineeringProfile(repos);
  const languages = buildLanguageShares(repos);
  const frameworks = buildFrameworkShares(repos);
  const topRepositories = buildTopRepositories(repos);
  const recentActivity: DeveloperRecentActivity = {
    ...buildRecentActivity(repos),
    commitsLastYear,
    pullRequestsLastYear,
    releases,
  };
  const totalStars = repos.reduce((acc, r) => acc + r.stargazers_count, 0);

  const aiContext: DeveloperAiContext = {
    username: user.login,
    name: user.name,
    bio: user.bio,
    followers: user.followers,
    publicRepoCount: user.public_repos,
    totalStars,
    languages: languages.slice(0, 5).map((l) => l.name),
    frameworks: frameworks.slice(0, 5).map((f) => f.name),
    engineeringProfile: engineeringProfile.map((a) => `${a.name} (${a.percentage}%)`),
    topRepos: topRepositories.slice(0, 6).map((r) => ({
      fullName: r.fullName,
      stars: r.stars,
      language: r.language,
    })),
    recentActivity: {
      commitsLastYear,
      pullRequestsLastYear,
      recentlyActiveRepos: recentActivity.updatedRepos.length,
    },
  };

  const aiSummary = await generateDeveloperAiSummary(aiContext);

  const profile: DeveloperProfile = {
    username: user.login,
    name: user.name,
    avatarUrl: user.avatar_url,
    bio: user.bio,
    company: user.company,
    location: user.location,
    blogUrl: user.blog,
    twitterUsername: user.twitter_username,
    profileUrl: user.html_url,
    createdAt: user.created_at,
    followers: user.followers,
    following: user.following,
    publicRepoCount: user.public_repos,
    totalStars,
    engineeringProfile,
    languages,
    frameworks,
    topRepositories,
    recentActivity,
    commitTimestamps,
    aiSummary,
    analyzedAt: new Date().toISOString(),
    meta: {
      fromCache: false,
      elapsedMs: Date.now() - startedAt,
      apiCalls: counter.n,
    },
  };

  analysisCache.set(`developer:${username}`, profile);
  return profile;
}
