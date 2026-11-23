import 'dotenv/config';
import path from 'node:path';

function int(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const config = {
  port: int(process.env.PORT, 5000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProduction: process.env.NODE_ENV === 'production',

  github: {
    token: process.env.GITHUB_TOKEN?.trim() || null,
    baseUrl: (process.env.GITHUB_API_BASE ?? 'https://api.github.com').replace(/\/$/, ''),
    perPage: int(process.env.GITHUB_PER_PAGE, 100),
  },

  cache: {
    /** How long a fully-built repo analysis stays in memory. */
    analysisTtlMs: int(process.env.CACHE_TTL_SECONDS, 1800) * 1000,
    /** How long raw GitHub responses stay in memory (protects against rate limits). */
    githubTtlMs: int(process.env.GITHUB_CACHE_TTL_SECONDS, 900) * 1000,
    maxEntries: int(process.env.CACHE_MAX_ENTRIES, 500),
  },

  history: {
    /** Set HISTORY_ENABLED=false to turn off health-over-time tracking. */
    enabled: process.env.HISTORY_ENABLED?.trim().toLowerCase() !== 'false',
    /** SQLite file (or ":memory:"). Defaults to ./data/devpulse.db relative to the working directory. */
    dbPath: process.env.HISTORY_DB_PATH?.trim() || path.resolve(process.cwd(), 'data', 'devpulse.db'),
    /** Minimum gap between two saved snapshots of the same repo (0 = save every fresh analysis). */
    minIntervalMs: int(process.env.HISTORY_MIN_INTERVAL_MINUTES, 360) * 60_000,
    /** Oldest snapshots beyond this count are pruned per repository. */
    maxPerRepo: int(process.env.HISTORY_MAX_PER_REPO, 365),
  },

  ai: {
    /**
     * Which AI writes the summaries: auto | gemini | anthropic | ollama | none.
     * "auto" uses a hosted model if its API key is set, then Ollama, then the
     * built-in rule-based summary.
     */
    provider: (process.env.AI_PROVIDER ?? 'auto').trim().toLowerCase(),
    /** Ceiling for one hosted-model call. */
    hostedTimeoutMs: int(process.env.AI_HOSTED_TIMEOUT_MS, 30_000),
    gemini: {
      apiKey: process.env.GEMINI_API_KEY?.trim() || null,
      model: process.env.GEMINI_MODEL?.trim() || 'gemini-flash-lite-latest',
    },
    anthropic: {
      apiKey: process.env.ANTHROPIC_API_KEY?.trim() || null,
      model: process.env.ANTHROPIC_MODEL?.trim() || 'claude-haiku-5-5',
    },
  },

  ollama: {
    /** Base URL of the local Ollama server. */
    baseUrl: (process.env.OLLAMA_BASE_URL ?? 'http://localhost:11434').replace(/\/$/, ''),
    model: process.env.OLLAMA_MODEL ?? 'llama3.2:3b',
    /** Local LLM inference can be slow on first load; keep a generous ceiling. */
    timeoutMs: int(process.env.OLLAMA_TIMEOUT_MS, 120000),
  },
} as const;
