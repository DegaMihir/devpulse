import { ExternalLink } from 'lucide-react';
import type { RepoSignal, RepositoryAnalysis, SignalStatus } from '@devpulse/shared';
import { ChartCard } from '../ui/ChartCard';

const STATUS: Record<SignalStatus, { label: string; color: string }> = {
  good: { label: 'Good', color: '#10B981' },
  warn: { label: 'Watch', color: '#F59E0B' },
  bad: { label: 'Risk', color: '#F43F5E' },
  unknown: { label: 'Unknown', color: '#8E8EA0' },
};

function SignalCard({ signal }: { signal: RepoSignal }) {
  const status = STATUS[signal.status];
  return (
    <article className="rounded-2xl border border-line bg-surface-2 p-4">
      <div className="flex items-start justify-between gap-3">
        <h4 className="text-sm font-semibold text-ink">{signal.label}</h4>
        <span
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
          style={{ color: status.color, borderColor: `${status.color}55`, background: `${status.color}1A` }}
        >
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: status.color }} />
          {status.label}
        </span>
      </div>
      <p className="mt-2 font-display text-xl font-bold text-ink">{signal.value}</p>
      <p className="mt-1.5 text-xs leading-relaxed text-muted">{signal.detail}</p>
      {signal.url ? (
        <a
          href={signal.url}
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
        >
          View on GitHub <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
      ) : null}
    </article>
  );
}

export function SignalsSection({ analysis }: { analysis: RepositoryAnalysis }) {
  const signals = analysis.signals ?? [];
  if (signals.length === 0) return null;

  const counts = signals.reduce<Record<SignalStatus, number>>(
    (acc, s) => ({ ...acc, [s.status]: acc[s.status] + 1 }),
    { good: 0, warn: 0, bad: 0, unknown: 0 },
  );
  const known = signals.length - counts.unknown;

  return (
    <ChartCard
      title="Risk and trust signals"
      subtitle={`${counts.good} of ${known} checks look good${counts.unknown ? ` · ${counts.unknown} could not be checked` : ''}. These explain the picture and do not change the health score.`}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {signals.map((signal) => (
          <SignalCard key={signal.key} signal={signal} />
        ))}
      </div>
    </ChartCard>
  );
}
