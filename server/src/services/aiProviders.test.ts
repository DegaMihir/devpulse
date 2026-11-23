import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildProviders, describeAiSetup, geminiProvider, type AiSettings } from './aiProviders';

const base: AiSettings = {
  provider: 'auto',
  hostedTimeoutMs: 1000,
  gemini: { apiKey: null, model: 'gemini-test' },
  anthropic: { apiKey: null, model: 'claude-test' },
  ollama: { baseUrl: 'http://localhost:11434', model: 'llama-test', timeoutMs: 1000 },
};

const names = (settings: AiSettings) => buildProviders(settings).map((p) => p.name);

describe('buildProviders', () => {
  it('uses only Ollama when no hosted key is set', () => {
    expect(names(base)).toEqual(['ollama']);
  });

  it('tries hosted providers first in auto mode, Gemini before Claude', () => {
    const both = { ...base, gemini: { ...base.gemini, apiKey: 'g' }, anthropic: { ...base.anthropic, apiKey: 'a' } };
    expect(names(both)).toEqual(['gemini', 'anthropic', 'ollama']);
  });

  it('honours an explicit provider and still falls back to Ollama', () => {
    const both = { ...base, gemini: { ...base.gemini, apiKey: 'g' }, anthropic: { ...base.anthropic, apiKey: 'a' } };
    expect(names({ ...both, provider: 'anthropic' })).toEqual(['anthropic', 'ollama']);
    expect(names({ ...both, provider: 'gemini' })).toEqual(['gemini', 'ollama']);
    expect(names({ ...both, provider: 'ollama' })).toEqual(['ollama']);
  });

  it('skips a chosen hosted provider that has no key', () => {
    expect(names({ ...base, provider: 'gemini' })).toEqual(['ollama']);
  });

  it('turns every provider off with "none" and treats unknown values as auto', () => {
    expect(names({ ...base, provider: 'none' })).toEqual([]);
    expect(names({ ...base, provider: 'something-else' })).toEqual(['ollama']);
  });

  it('reports the model of each provider', () => {
    const settings = { ...base, anthropic: { ...base.anthropic, apiKey: 'a' } };
    expect(buildProviders(settings).map((p) => p.model)).toEqual(['claude-test', 'llama-test']);
  });
});

describe('describeAiSetup', () => {
  it('lists the chain and never prints a key', () => {
    const lines = describeAiSetup({ ...base, gemini: { ...base.gemini, apiKey: 'SECRET-KEY-123' } });
    expect(lines.join(' ')).toContain('gemini (gemini-test) → ollama (llama-test) → rule-based fallback');
    expect(lines.join(' ')).not.toContain('SECRET-KEY-123');
  });

  it('warns when a chosen provider has no key', () => {
    expect(describeAiSetup({ ...base, provider: 'anthropic' }).join(' ')).toContain('ANTHROPIC_API_KEY is not set');
  });
});

describe('Gemini provider', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('sends the key in a header, not the URL, and returns the model text', async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({ candidates: [{ content: { parts: [{ text: '{"summary":"ok"}' }] } }] }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const text = await geminiProvider('SECRET-KEY-123', 'gemini-test', 1000).chat('system text', 'user text');

    expect(text).toBe('{"summary":"ok"}');
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain('/models/gemini-test:generateContent');
    expect(url).not.toContain('SECRET-KEY-123');
    expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe('SECRET-KEY-123');
    const body = JSON.parse(init.body as string);
    expect(body.systemInstruction.parts[0].text).toBe('system text');
    expect(body.contents[0].parts[0].text).toBe('user text');
  });

  it('returns null on an HTTP error without throwing', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: { message: 'quota' } }, { status: 429 })));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(await geminiProvider('k', 'm', 1000).chat('s', 'u')).toBeNull();
  });

  it('returns null when the network call fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('offline'))));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(await geminiProvider('k', 'm', 1000).chat('s', 'u')).toBeNull();
  });
});
