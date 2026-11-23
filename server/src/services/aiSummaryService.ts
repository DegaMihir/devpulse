import type { AiMetricsContext, AiSummary, DeveloperAiContext, DeveloperAiSummary } from '@devpulse/shared';
import { buildProviders, settingsFromConfig, type AiProvider } from './aiProviders';

/**
 * Generates the natural-language summaries.
 *
 * Providers are tried in order (a hosted model such as Gemini or Claude when
 * its API key is set, then local Ollama). Only the *derived* metrics context is
 * sent to a model — never raw GitHub payloads. If every provider is
 * unreachable, declines, or returns something unusable, we fall back to a
 * deterministic, rule-based summary so the dashboard never ships without one.
 */

let defaultProviders: AiProvider[] | null = null;
function getProviders(): AiProvider[] {
  defaultProviders ??= buildProviders(settingsFromConfig());
  return defaultProviders;
}

/** Trims, drops empties and removes repeats (ignoring case) from a model's list. */
export function uniqueStrings(list: unknown[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of list) {
    if (typeof item !== 'string') continue;
    const text = item.trim();
    const key = text.toLowerCase();
    if (!text || seen.has(key)) continue;
    seen.add(key);
    result.push(text);
  }
  return result;
}

const SYSTEM_PROMPT = `You are a rigorous open-source software analyst for a tool called DevPulse.
You are given a compact metrics digest for a GitHub repository and must produce a health assessment.
Follow these rules strictly:
- Base every claim only on the metrics provided. Never invent data.
- Respond with ONLY valid JSON. No markdown fences, no commentary.
- The JSON must match exactly this shape:
  {
    "summary": string (2-4 sentences, plain English, covers health + trajectory),
    "strengths": string[] (3-5 items),
    "weaknesses": string[] (2-4 items),
    "recommendation": string (exactly one line, e.g. "Recommended for production use" or "Use with caution — evaluate alternatives")
  }`;

interface RawAiResponse {
  summary?: string;
  strengths?: string[];
  weaknesses?: string[];
  recommendation?: string;
  focus?: string[];
}

function extractJson(text: string): RawAiResponse | null {
  try {
    return JSON.parse(text) as RawAiResponse;
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]) as RawAiResponse;
      } catch {
        return null;
      }
    }
    return null;
  }
}

/**
 * Asks each provider in turn until one returns something `accept` can use.
 * Providers never throw (they return null on failure), so this never throws.
 */
async function askProviders<T>(
  providers: AiProvider[],
  system: string,
  user: string,
  accept: (raw: RawAiResponse) => T | null,
  what: string,
): Promise<{ value: T; provider: AiProvider } | null> {
  for (const provider of providers) {
    const text = await provider.chat(system, user);
    if (!text) continue;

    const parsed = extractJson(text);
    const value = parsed ? accept(parsed) : null;
    if (value) return { value, provider };

    console.error(`[ai] unusable ${provider.name} ${what} response, len=${text.length}`, text.slice(0, 160));
  }
  return null;
}

export async function generateAiSummary(
  context: AiMetricsContext,
  providers: AiProvider[] = getProviders(),
): Promise<AiSummary> {
  const result = await askProviders(
    providers,
    SYSTEM_PROMPT,
    `Here are the metrics:\n\n${JSON.stringify(context)}`,
    (raw) => {
      if (typeof raw.summary !== 'string' || !raw.summary.trim() || !Array.isArray(raw.strengths)) return null;
      const strengths = uniqueStrings(raw.strengths).slice(0, 5);
      if (strengths.length === 0) return null;
      return {
        summary: raw.summary.trim(),
        strengths,
        weaknesses: uniqueStrings(raw.weaknesses ?? []).slice(0, 4),
        recommendation: raw.recommendation?.trim() || recommendationFor(context),
      };
    },
    'summary',
  );

  if (result) {
    return { ...result.value, generatedBy: result.provider.name, model: result.provider.model };
  }
  return fallbackSummary(context);
}

function recommendationFor(context: AiMetricsContext): string {
  const score = context.healthScore.score;
  if (score >= 75) return 'Recommended for production use.';
  if (score >= 50) return 'Suitable for evaluation — monitor key metrics.';
  return 'Use with caution — evaluate alternatives.';
}

// ── Developer profile summaries ──────────────────────────────────────────────

const DEVELOPER_SYSTEM_PROMPT = `You are a rigorous engineering-profile analyst for DevPulse.
You are given a compact digest of a GitHub developer's PUBLIC activity and must describe their engineering focus.
Follow these rules strictly:
- Base every claim only on the data provided. Never invent experience, employers, or skills.
- This is an inference from public repos — do NOT present it as a verified skill assessment.
- Respond with ONLY valid JSON. No markdown fences, no commentary.
- The JSON must match exactly this shape:
  {
    "summary": string (2-4 sentences, plain English, about their engineering focus and habits),
    "focus": string[] (3-5 short focus areas, e.g. "Full-stack TypeScript", "Developer tooling")
  }`;

export async function generateDeveloperAiSummary(
  context: DeveloperAiContext,
  providers: AiProvider[] = getProviders(),
): Promise<DeveloperAiSummary> {
  const result = await askProviders(
    providers,
    DEVELOPER_SYSTEM_PROMPT,
    `Here is the developer profile digest:\n\n${JSON.stringify(context)}`,
    (raw) => {
      if (typeof raw.summary !== 'string' || !raw.summary.trim()) return null;
      return { summary: raw.summary.trim(), focus: uniqueStrings(raw.focus ?? []).slice(0, 5) };
    },
    'developer',
  );

  if (result) {
    return { ...result.value, generatedBy: result.provider.name, model: result.provider.model };
  }
  return developerFallbackSummary(context);
}

/** Deterministic fallback so the developer profile works with no LLM. */
export function developerFallbackSummary(context: DeveloperAiContext): DeveloperAiSummary {
  const primary = context.engineeringProfile[0] ?? null;
  const language = context.languages[0] ?? 'unclear';
  const framework = context.frameworks[0] ?? null;

  const focus = [...context.engineeringProfile];
  if (framework && !focus.some((f) => f.toLowerCase().includes(framework.toLowerCase()))) {
    focus.push(framework);
  }

  const summary =
    `${context.name ?? context.username} maintains ${context.publicRepoCount} public repos with ` +
    `${context.totalStars.toLocaleString()} combined stars. ` +
    (primary
      ? `Their public activity leans towards ${primary.toLowerCase()}, most visibly in ${language}. `
      : `Their most visible language is ${language}. `) +
    (framework ? `They frequently build with ${framework}. ` : '') +
    (context.recentActivity.commitsLastYear !== null
      ? `Over the last year they authored ${context.recentActivity.commitsLastYear.toLocaleString()} public commits. `
      : '') +
    `This profile is an inference from public activity, not a verified assessment.`;

  return {
    summary,
    focus: focus.slice(0, 5),
    generatedBy: 'fallback',
    model: null,
  };
}

/**
 * Deterministic fallback so the app works without an API key or when the LLM
 * is unreachable. Derives honest copy straight from the metrics.
 */
export function fallbackSummary(context: AiMetricsContext): AiSummary {
  const { healthScore, stars, issues, pullRequests, contributors, commitActivity, releases, languages, description } =
    context;
  const label = healthScore.label;
  const mainLang = languages[0] ?? 'No primary language';
  const avgCommits = commitActivity.avgPerWeek.toFixed(1);

  const summary =
    `${context.fullName} scores ${healthScore.score}/100 (${label}). ` +
    `It has ${stars.toLocaleString()} stars, ${mainLang} as its top language, and ` +
    `${contributors.total} contributors with ${contributors.activeLast90Days} active in the last 90 days, ` +
    `averaging ${avgCommits} commits/week. ` +
    (description ? `${description.slice(0, 90)}${description.length > 90 ? '…' : ''} ` : '') +
    `Issue resolution sits at ${Math.round(issues.closeRate * 100)}% with PRs merging at ` +
    `${Math.round(pullRequests.mergeRate * 100)}%, and ${releases.total} releases published so far.`;

  const strengths: string[] = [];
  if (stars >= 1000) strengths.push('Strong community traction with meaningful adoption signals.');
  if (contributors.activeLast90Days >= 5) strengths.push('Healthy contributor diversity with multiple active maintainers.');
  if (issues.closeRate >= 0.7) strengths.push(`Solid issue hygiene — ${Math.round(issues.closeRate * 100)}% of issues get resolved.`);
  if (pullRequests.mergeRate >= 0.7) strengths.push(`Efficient review workflow — ${Math.round(pullRequests.mergeRate * 100)}% of PRs are merged.`);
  if (releases.total >= 10 && releases.latestAt) strengths.push('Regular release cadence shows an ongoing maintenance commitment.');
  if (strengths.length === 0) strengths.push('Repository is active and accessible on GitHub.');

  const weaknesses: string[] = [];
  if (healthScore.score < 50) weaknesses.push('Overall health is low across multiple dimensions — evaluate before depending on it.');
  if (contributors.activeLast90Days < 2 && contributors.total > 0) weaknesses.push('Very few contributors active recently — bus-factor risk.');
  if (issues.open > issues.closed && issues.total > 0) weaknesses.push('Open issues outnumber resolved ones.');
  if (pullRequests.mergeRate < 0.5 && pullRequests.total > 0) weaknesses.push('A large share of pull requests are not being merged.');
  if (weaknesses.length === 0) weaknesses.push('No significant risks detected from the sampled metrics.');

  return {
    summary,
    strengths: uniqueStrings(strengths).slice(0, 5),
    weaknesses: uniqueStrings(weaknesses).slice(0, 4),
    recommendation: recommendationFor(context),
    generatedBy: 'fallback',
    model: null,
  };
}
