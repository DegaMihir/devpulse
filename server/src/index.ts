import { createApp } from './app';
import { config } from './config';
import { initHistory } from './services/historyService';
import { describeAiSetup, settingsFromConfig } from './services/aiProviders';

const app = createApp();

const server = app.listen(config.port, () => {
  console.log(`[devpulse] API listening on http://localhost:${config.port}`);
  console.log(
    `[devpulse] GitHub token: ${config.github.token ? 'configured ✓' : 'NOT configured (anonymous 60 req/hr limit)'}`,
  );
  initHistory();
  for (const line of describeAiSetup(settingsFromConfig())) console.log(`[devpulse] ${line}`);
  void checkOllama();
});

/** Lightweight startup probe so the operator immediately sees AI availability. */
async function checkOllama() {
  try {
    const res = await fetch(`${config.ollama.baseUrl}/api/tags`, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { models?: Array<{ name: string }> };
    const installed = (data.models ?? []).map((m) => m.name);
    const family = config.ollama.model.split(':')[0];
    const modelReady = installed.includes(config.ollama.model) || installed.some((m) => m.startsWith(`${family}:`));
    console.log(
      `[devpulse] Ollama: ${config.ollama.baseUrl} — connected ✓, ` +
        (modelReady
          ? `model ${config.ollama.model} available ✓`
          : `model ${config.ollama.model} NOT installed (run: ollama pull ${config.ollama.model})`),
    );
  } catch (err) {
    console.log(
      `[devpulse] Ollama: ${config.ollama.baseUrl} — NOT reachable` +
        (err instanceof Error ? ` (${err.message})` : '') +
        `. Falling back to rule-based summaries.`,
    );
  }
}

function shutdown(signal: string) {
  console.log(`[devpulse] ${signal} received, shutting down…`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
