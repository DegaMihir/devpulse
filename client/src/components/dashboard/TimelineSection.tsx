import { GitCommit, GitFork, Package } from 'lucide-react';
import type { RepositoryAnalysis } from '@devpulse/shared';
import { formatDate } from '../../utils/format';
import { ChartCard } from '../ui/ChartCard';

const kindMeta = {
  created: { icon: GitFork, tone: 'text-accent bg-accent-soft' },
  release: { icon: Package, tone: 'text-cyan bg-cyan/10' },
  milestone: { icon: GitCommit, tone: 'text-emerald bg-emerald/10' },
} as const;

export function TimelineSection({ analysis }: { analysis: RepositoryAnalysis }) {
  const { timeline } = analysis;

  return (
    <ChartCard title="Repository timeline" subtitle="Key milestones since creation" bodyClassName="max-h-[420px] overflow-y-auto pr-1" className="h-full">
      {timeline.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center">
          <GitFork className="h-8 w-8 text-muted" />
          <p className="text-sm text-muted">No timeline events available for this repository.</p>
        </div>
      ) : (
        <ol className="relative ml-2 space-y-5 border-l border-line pl-5">
          {timeline.map((event, i) => {
            const meta = kindMeta[event.kind];
            const Icon = meta.icon;
            return (
              <li key={`${event.kind}-${event.date}-${i}`} className="relative">
                <span className="absolute -left-[26px] top-0.5 flex h-3 w-3 items-center justify-center rounded-full border-2 border-bg bg-accent" />
                <div className="flex items-center gap-2">
                  <span className={`flex h-6 w-6 items-center justify-center rounded-lg ${meta.tone}`}>
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <p className="text-sm font-semibold text-ink">{event.title}</p>
                  <span className="ml-auto shrink-0 text-xs text-muted">{formatDate(event.date)}</span>
                </div>
                <p className="mt-1 pl-8 text-xs leading-relaxed text-muted">{event.description}</p>
              </li>
            );
          })}
        </ol>
      )}
    </ChartCard>
  );
}
