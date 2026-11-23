import { Bot, CheckCircle2, Sparkles, TriangleAlert } from 'lucide-react';
import { describeAiOrigin, type RepositoryAnalysis } from '@devpulse/shared';
import { Badge } from '../ui/Badge';

export function AiSummarySection({ analysis }: { analysis: RepositoryAnalysis }) {
  const { aiSummary } = analysis;
  const isAi = aiSummary.generatedBy !== 'fallback';

  return (
    <section className="animate-fade-up overflow-hidden rounded-2xl border border-accent/25 bg-gradient-to-br from-accent-soft via-surface to-surface p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-white shadow-glow">
            {isAi ? <Bot className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
          </span>
          <div>
            <h3 className="font-display text-xl font-semibold text-ink">AI health summary</h3>
            <p className="text-xs text-muted">Generated from the computed metrics</p>
          </div>
        </div>
        <Badge variant={isAi ? 'accent' : 'default'}>
          {describeAiOrigin(aiSummary)}
        </Badge>
      </div>

      <p className="mt-5 max-w-3xl text-[15px] leading-relaxed text-ink">{aiSummary.summary}</p>

      <div className="mt-6 flex flex-wrap gap-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald/30 bg-emerald/10 px-4 py-2 text-sm font-semibold text-emerald">
          <CheckCircle2 className="h-4 w-4" />
          Recommendation
        </span>
        <p className="inline-flex items-center rounded-full border border-line bg-surface-2 px-4 py-2 text-sm font-medium text-ink">
          {aiSummary.recommendation}
        </p>
      </div>
    </section>
  );
}

export function StrengthsWeaknesses({ analysis }: { analysis: RepositoryAnalysis }) {
  const { aiSummary } = analysis;

  return (
    <section className="grid animate-fade-up gap-5 md:grid-cols-2">
      <div className="card p-6">
        <h3 className="inline-flex items-center gap-2 font-display text-lg font-semibold text-ink">
          <CheckCircle2 className="h-5 w-5 text-emerald" />
          Strengths
        </h3>
        <ul className="mt-4 space-y-3">
          {aiSummary.strengths.map((strength, index) => (
            <li key={`${index}-${strength}`} className="flex items-start gap-2.5 text-sm leading-relaxed text-ink">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
              {strength}
            </li>
          ))}
        </ul>
      </div>
      <div className="card p-6">
        <h3 className="inline-flex items-center gap-2 font-display text-lg font-semibold text-ink">
          <TriangleAlert className="h-5 w-5 text-amber" />
          Weaknesses / risks
        </h3>
        <ul className="mt-4 space-y-3">
          {aiSummary.weaknesses.map((weakness, index) => (
            <li key={`${index}-${weakness}`} className="flex items-start gap-2.5 text-sm leading-relaxed text-ink">
              <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber" />
              {weakness}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
