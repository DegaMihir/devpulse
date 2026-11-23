import Anthropic from '@anthropic-ai/sdk';
import type { AiOrigin } from '@devpulse/shared';
import { config } from '../config';

/**
 * The AI "writers" DevPulse can ask for a summary, tried in order until one
 * answers. Every provider swallows its own errors and returns `null`, so a
 * failure just moves on to the next provider and finally to the rule-based
 * summary. API keys are read from the environment only and are never logged.
 */

export interface AiProvider {
  name: Exclude<AiOrigin, 'fallback'>;
  model: string;
  /** One-shot call. Returns the raw text, or null when the provider failed. */
  chat(system: string, user: string): Promise<string | null>;
}

export interface AiSettings {
  /** auto | gemini | anthropic | ollama | none (anything else is treated as auto). */
  provider: string;
  hostedTimeoutMs: number;
  gemini: { apiKey: string | null; model: string };
  anthropic: { apiKey: string | null; model: string };
  ollama: { baseUrl: string; model: string; timeoutMs: number };
}

export function settingsFromConfig(): AiSettings {
  return {
    provider: config.ai.provider,
    hostedTimeoutMs: config.ai.hostedTimeoutMs,
    gemini: config.ai.gemini,
    anthropic: config.ai.anthropic,
    ollama: config.ollama,
  };
}

const short = (text: string, max = 200) => text.replace(/\s+/g, ' ').trim().slice(0, max);

// ── Gemini (REST) ─────────────────────────────────────────────────────────────

export function geminiProvider(apiKey: string, model: string, timeoutMs: number): AiProvider {
  return {
    name: 'gemini',
    model,
    async chat(system, user) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
          {
            method: 'POST',
            // The key travels in a header, never in the URL, so it cannot end up in logs.
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: system }] },
              contents: [{ role: 'user', parts: [{ text: user }] }],
              generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 2048 },
            }),
            signal: AbortSignal.timeout(timeoutMs),
          },
        );

        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
          console.error(`[ai] Gemini responded with HTTP ${res.status}: ${short(body?.error?.message ?? '')}`);
          return null;
        }

        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? '').join('');
        return text.trim() ? text : null;
      } catch (err) {
        console.error(`[ai] Gemini call failed (model=${model}):`, err instanceof Error ? err.message : String(err));
        return null;
      }
    },
  };
}

// ── Claude (official SDK) ─────────────────────────────────────────────────────

export function anthropicProvider(apiKey: string, model: string, timeoutMs: number): AiProvider {
  const client = new Anthropic({ apiKey, timeout: timeoutMs, maxRetries: 1 });
  return {
    name: 'anthropic',
    model,
    async chat(system, user) {
      try {
        const response = await client.messages.create({
          model,
          max_tokens: 2048,
          system,
          // A short JSON summary needs little thinking; low effort keeps it fast and cheap.
          output_config: { effort: 'low' },
          messages: [{ role: 'user', content: user }],
        });

        if (response.stop_reason === 'refusal') {
          console.error(`[ai] Claude declined the request (model=${model}).`);
          return null;
        }
        const text = response.content
          .filter((block): block is Anthropic.TextBlock => block.type === 'text')
          .map((block) => block.text)
          .join('');
        return text.trim() ? text : null;
      } catch (err) {
        if (err instanceof Anthropic.APIError) {
          console.error(`[ai] Claude responded with HTTP ${err.status ?? '?'}: ${short(err.message)}`);
        } else {
          console.error(`[ai] Claude call failed (model=${model}):`, err instanceof Error ? err.message : String(err));
        }
        return null;
      }
    },
  };
}

// ── Ollama (local) ────────────────────────────────────────────────────────────

export function ollamaProvider(settings: AiSettings['ollama']): AiProvider {
  return {
    name: 'ollama',
    model: settings.model,
    async chat(system, user) {
      try {
        const res = await fetch(`${settings.baseUrl}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: settings.model,
            stream: false,
            format: 'json',
            messages: [
              { role: 'system', content: system },
              { role: 'user', content: user },
            ],
          }),
          signal: AbortSignal.timeout(settings.timeoutMs),
        });

        if (!res.ok) {
          console.error(`[ai] Ollama responded with HTTP ${res.status}:`, short(await res.text().catch(() => ''), 300));
          return null;
        }
        const data = (await res.json()) as { message?: { content?: string } };
        return data.message?.content ?? null;
      } catch (err) {
        console.error(
          `[ai] Ollama call failed (model=${settings.model}, baseUrl=${settings.baseUrl}):`,
          err instanceof Error ? err.message : String(err),
        );
        return null;
      }
    },
  };
}

// ── Choosing the providers ────────────────────────────────────────────────────

/** Providers to try, in order. A hosted provider without an API key is skipped. */
export function buildProviders(settings: AiSettings): AiProvider[] {
  const gemini = settings.gemini.apiKey
    ? geminiProvider(settings.gemini.apiKey, settings.gemini.model, settings.hostedTimeoutMs)
    : null;
  const anthropic = settings.anthropic.apiKey
    ? anthropicProvider(settings.anthropic.apiKey, settings.anthropic.model, settings.hostedTimeoutMs)
    : null;
  const ollama = ollamaProvider(settings.ollama);

  const pick = (...list: Array<AiProvider | null>) => list.filter((p): p is AiProvider => p !== null);

  switch (settings.provider) {
    case 'none':
      return [];
    case 'ollama':
      return [ollama];
    case 'gemini':
      return pick(gemini, ollama);
    case 'anthropic':
      return pick(anthropic, ollama);
    default:
      return pick(gemini, anthropic, ollama);
  }
}

/** Startup log lines describing the AI setup (never includes a key). */
export function describeAiSetup(settings: AiSettings): string[] {
  const providers = buildProviders(settings);
  const lines = [
    providers.length > 0
      ? `AI summaries: ${providers.map((p) => `${p.name} (${p.model})`).join(' → ')} → rule-based fallback`
      : 'AI summaries: rule-based only (AI_PROVIDER=none)',
  ];
  if (settings.provider === 'gemini' && !settings.gemini.apiKey) {
    lines.push('AI_PROVIDER=gemini but GEMINI_API_KEY is not set — skipping Gemini.');
  }
  if (settings.provider === 'anthropic' && !settings.anthropic.apiKey) {
    lines.push('AI_PROVIDER=anthropic but ANTHROPIC_API_KEY is not set — skipping Claude.');
  }
  return lines;
}
