import { Bot, Sparkles } from 'lucide-react';
import { describeAiOrigin, type DeveloperProfile } from '@devpulse/shared';
import { Badge } from '../ui/Badge';

export function DeveloperAiSection({ profile }: { profile: DeveloperProfile }) {
  const { aiSummary } = profile;
  const isAi = aiSummary.generatedBy !== 'fallback';

  return (
    <section className="animate-fade-up overflow-hidden rounded-2xl border border-accent/25 bg-gradient-to-br from-accent-soft via-surface to-surface p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-white shadow-glow">
            {isAi ? <Bot className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
          </span>
          <div>
            <h3 className="font-display text-xl font-semibold text-ink">AI developer summary</h3>
            <p className="text-xs text-muted">Inferred from public activity, not a verified assessment</p>
          </div>
        </div>
        <Badge variant={isAi ? 'accent' : 'default'}>
          {describeAiOrigin(aiSummary)}
        </Badge>
      </div>

      <p className="mt-5 max-w-3xl text-[15px] leading-relaxed text-ink">{aiSummary.summary}</p>

      {aiSummary.focus.length > 0 ? (
        <div className="mt-6">
          <p className="text-xs font-medium uppercase tracking-wider text-muted">Focus areas</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {aiSummary.focus.map((item, index) => (
              <span
                key={`${index}-${item}`}
                className="inline-flex items-center rounded-full border border-accent/30 bg-accent-soft px-3.5 py-1.5 text-sm font-semibold text-accent"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
