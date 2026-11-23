import { useState } from 'react';
import { ChevronDown, ExternalLink } from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { RepositoryAnalysis } from '@devpulse/shared';
import { formatRelative } from '../../utils/format';
import { usePalette } from '../../hooks/usePalette';
import { ChartCard } from '../ui/ChartCard';
import { ChartTooltip } from './charts/ChartTooltip';
import { Badge } from '../ui/Badge';
import { cn } from '../../utils/cn';

const TOP_N = 10;

export function ContributorSection({ analysis }: { analysis: RepositoryAnalysis }) {
  const [expanded, setExpanded] = useState<number | null>(null);
  const palette = usePalette();
  const contributors = analysis.contributors.slice(0, TOP_N);
  const maxCommits = Math.max(1, contributors[0]?.totalCommits ?? 1);
  const activeCount = analysis.contributors.filter((c) => c.activeLast90Days).length;

  return (
    <ChartCard
      title="Top contributors"
      subtitle={`${analysis.contributors.length.toLocaleString()} total · ${activeCount} active in the last 90 days`}
      bodyClassName="-mx-2"
    >
      {contributors.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted">
          <span className="text-sm text-muted">No contributor data found for this repository.</span>
        </p>
      ) : (
      <ol className="space-y-1">
        {contributors.map((contributor, index) => {
          const share = (contributor.totalCommits / maxCommits) * 100;
          const isExpanded = expanded === index;
          const hasActivity = contributor.weeks.length > 0;

          return (
            <li key={contributor.login} className="overflow-hidden rounded-xl transition-colors">
              <button
                type="button"
                onClick={() => setExpanded(isExpanded ? null : index)}
                className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-surface-2/70"
              >
                <span className="w-5 shrink-0 text-xs font-semibold tabular-nums text-muted">{index + 1}</span>
                <img
                  src={contributor.avatarUrl}
                  alt={contributor.login}
                  className="h-9 w-9 shrink-0 rounded-full border border-line"
                  loading="lazy"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-semibold text-ink">@{contributor.login}</span>
                    {contributor.activeLast90Days ? (
                      <Badge variant="success" className="hidden sm:inline-flex">
                        Active
                      </Badge>
                    ) : null}
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line/50">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${share}%`, background: palette.series[0] }}
                      />
                    </div>
                    <span className="shrink-0 text-xs tabular-nums text-muted">
                      {contributor.totalCommits.toLocaleString()} commits
                    </span>
                  </div>
                </div>
                <ChevronDown
                  className={cn('h-4 w-4 shrink-0 text-muted transition-transform duration-300', isExpanded && 'rotate-180')}
                />
              </button>

              {isExpanded && (
                <div className="animate-fade-in bg-surface-2/50 px-12 pb-4 pt-2">
                  <div className="mb-2 flex items-center justify-between text-xs text-muted">
                    <span>Weekly commit activity</span>
                    <a
                      href={`https://github.com/${analysis.overview.fullName}/commits?author=${contributor.login}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 transition-colors hover:text-accent"
                    >
                      View commits <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  {hasActivity ? (
                    <div className="h-28">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={contributor.weeks.map((count, i) => ({ i, count }))} margin={{ top: 4, right: 4, bottom: 0, left: -22 }}>
                          <XAxis dataKey="i" tick={false} axisLine={{ stroke: palette.grid }} tickLine={false} />
                          <YAxis tick={{ fill: palette.muted, fontSize: 10 }} tickLine={false} axisLine={false} allowDecimals={false} width={30} />
                          <Tooltip content={<ChartTooltip labelFormatter={() => 'Week'} />} cursor={{ fill: palette.cursor }} />
                          <Bar dataKey="count" name="Commits" fill={palette.series[0]} radius={[2, 2, 0, 0]} maxBarSize={10} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <p className="py-4 text-center text-xs text-muted">
                      {contributor.lastContributionAt
                        ? `Last contribution ${formatRelative(contributor.lastContributionAt)} — granular activity unavailable.`
                        : 'Granular activity data unavailable for this contributor.'}
                    </p>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      )}
    </ChartCard>
  );
}
