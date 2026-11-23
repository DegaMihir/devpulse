import { CheckCheck, Clock4, GitMerge } from 'lucide-react';
import type { RepositoryAnalysis } from '@devpulse/shared';
import { formatDurationHours } from '../../utils/format';
import { ChartCard } from '../ui/ChartCard';
import { AnimatedNumber } from '../ui/AnimatedNumber';
import { PrDonut } from './charts/PrDonut';

export function PullRequestsSection({ analysis }: { analysis: RepositoryAnalysis }) {
  const { pullRequests } = analysis;

  return (
    <ChartCard
      title="Pull requests"
      subtitle="Merged / open / closed breakdown"
      right={
        <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald">
          <GitMerge className="h-3.5 w-3.5" />
          {Math.round(pullRequests.mergeRate * 100)}% merge rate
        </div>
      }
    >
      <PrDonut stats={pullRequests} />
      <div className="mt-4 grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-line bg-surface-2/60 p-3">
          <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted">
            <CheckCheck className="h-3.5 w-3.5" /> Merged
          </p>
          <p className="mt-1 font-display text-xl font-semibold text-ink tabular-nums">
            <AnimatedNumber value={pullRequests.merged} />
          </p>
        </div>
        <div className="rounded-xl border border-line bg-surface-2/60 p-3">
          <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted">
            <GitMerge className="h-3.5 w-3.5" /> Open
          </p>
          <p className="mt-1 font-display text-xl font-semibold text-ink tabular-nums">
            <AnimatedNumber value={pullRequests.open} />
          </p>
        </div>
        <div className="rounded-xl border border-line bg-surface-2/60 p-3">
          <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted">
            <Clock4 className="h-3.5 w-3.5" /> Avg merge
          </p>
          <p className="mt-1 truncate font-display text-xl font-semibold text-ink">
            {formatDurationHours(pullRequests.avgMergeTimeHours)}
          </p>
        </div>
      </div>
    </ChartCard>
  );
}
