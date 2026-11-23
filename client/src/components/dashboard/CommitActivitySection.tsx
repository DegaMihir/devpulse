import { useState } from 'react';
import type { RepositoryAnalysis } from '@devpulse/shared';
import { cn } from '../../utils/cn';
import { ChartCard } from '../ui/ChartCard';
import { CommitAreaChart } from './charts/CommitAreaChart';

type Mode = 'commits' | 'lines';

export function CommitActivitySection({ analysis }: { analysis: RepositoryAnalysis }) {
  const [mode, setMode] = useState<Mode>('commits');
  const { commitActivity } = analysis;

  const totalLines =
    commitActivity.weeks.reduce((acc, w) => acc + w.additions, 0) +
    commitActivity.weeks.reduce((acc, w) => acc + w.deletions, 0);

  return (
    <ChartCard
      title="Commit activity"
      subtitle={`${commitActivity.totalCommits.toLocaleString()} commits over the last ${commitActivity.weeks.length} weeks · ~${commitActivity.avgPerWeek}/week`}
      right={
        <div className="flex rounded-lg border border-line bg-surface-2 p-0.5 text-xs font-medium">
          {(['commits', 'lines'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={cn(
                'rounded-md px-3 py-1.5 transition-colors',
                mode === m ? 'bg-accent text-white' : 'text-muted hover:text-ink',
              )}
            >
              {m === 'commits' ? 'Commits' : 'Lines'}
            </button>
          ))}
        </div>
      }
    >
      {commitActivity.weeks.length > 0 ? (
        <>
          <CommitAreaChart data={commitActivity.weeks} mode={mode} />
          {mode === 'lines' ? (
            <p className="mt-2 text-right text-xs text-muted">
              {totalLines.toLocaleString()} lines changed in the period
            </p>
          ) : null}
        </>
      ) : (
        <p className="py-10 text-center text-sm text-muted">Commit activity data is unavailable.</p>
      )}
    </ChartCard>
  );
}
