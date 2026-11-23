import { CheckCircle2, Clock4, Inbox, Percent } from 'lucide-react';
import type { RepositoryAnalysis } from '@devpulse/shared';
import { formatDurationHours } from '../../utils/format';
import { ChartCard } from '../ui/ChartCard';
import { AnimatedNumber } from '../ui/AnimatedNumber';
import { IssueTrendChart } from './charts/IssueTrendChart';

export function IssuesSection({ analysis }: { analysis: RepositoryAnalysis }) {
  const { issues } = analysis;

  return (
    <ChartCard
      title="Issue trends"
      subtitle="Open vs resolved over the trailing 12 weeks"
      right={
        <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald">
          <Percent className="h-3.5 w-3.5" />
          {Math.round(issues.closeRate * 100)}% resolved
        </div>
      }
    >
      <IssueTrendChart data={issues.recentTrend} />
      <div className="mt-4 grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-line bg-surface-2/60 p-3">
          <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted">
            <Inbox className="h-3.5 w-3.5" /> Open
          </p>
          <p className="mt-1 font-display text-xl font-semibold text-ink tabular-nums">
            <AnimatedNumber value={issues.open} />
          </p>
        </div>
        <div className="rounded-xl border border-line bg-surface-2/60 p-3">
          <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted">
            <CheckCircle2 className="h-3.5 w-3.5" /> Resolved
          </p>
          <p className="mt-1 font-display text-xl font-semibold text-ink tabular-nums">
            <AnimatedNumber value={issues.closed} />
          </p>
        </div>
        <div className="rounded-xl border border-line bg-surface-2/60 p-3">
          <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted">
            <Clock4 className="h-3.5 w-3.5" /> Avg close
          </p>
          <p className="mt-1 truncate font-display text-xl font-semibold text-ink">
            {formatDurationHours(issues.avgCloseTimeHours)}
          </p>
        </div>
      </div>
    </ChartCard>
  );
}
