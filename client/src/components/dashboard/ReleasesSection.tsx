import { Rocket, Tag } from 'lucide-react';
import type { RepositoryAnalysis } from '@devpulse/shared';
import { formatDate } from '../../utils/format';
import { ChartCard } from '../ui/ChartCard';
import { Badge } from '../ui/Badge';

export function ReleasesSection({ analysis }: { analysis: RepositoryAnalysis }) {
  const { releases } = analysis;
  const latest = releases[0];

  return (
    <ChartCard
      title="Release timeline"
      subtitle={
        latest
          ? `${releases.length.toLocaleString()} releases · latest ${latest.tagName} on ${formatDate(latest.publishedAt)}`
          : 'No public releases yet'
      }
      bodyClassName="max-h-[420px] overflow-y-auto pr-1"
      className="h-full"
    >
      {releases.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-10 text-center">
          <Rocket className="h-8 w-8 text-muted" />
          <p className="text-sm text-muted">This repository hasn't published any releases yet.</p>
        </div>
      ) : (
        <ol className="relative ml-2 space-y-5 border-l border-line pl-5">
          {releases.slice(0, 20).map((release) => (
            <li key={release.tagName} className="relative">
              <span className="absolute -left-[26px] top-1 flex h-3 w-3 items-center justify-center rounded-full border-2 border-bg bg-accent" />
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={release.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-display text-sm font-semibold text-ink transition-colors hover:text-accent"
                >
                  <Tag className="h-3.5 w-3.5 text-accent" />
                  {release.tagName}
                </a>
                {release.isPrerelease ? <Badge variant="warning">Pre-release</Badge> : null}
                {release.isDraft ? <Badge>Draft</Badge> : null}
                <span className="ml-auto text-xs text-muted">{formatDate(release.publishedAt)}</span>
              </div>
              {release.name ? <p className="mt-0.5 text-xs text-muted">{release.name}</p> : null}
            </li>
          ))}
        </ol>
      )}
    </ChartCard>
  );
}
