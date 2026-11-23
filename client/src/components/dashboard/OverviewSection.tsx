import { BookOpen, CalendarDays, GitBranch, Globe, Home, Scale, Zap } from 'lucide-react';
import type { RepositoryAnalysis } from '@devpulse/shared';
import { formatDate, formatRelative, formatRepoSize } from '../../utils/format';
import { Badge } from '../ui/Badge';
import { Tag } from '../ui/Tag';

function MetaItem({ icon: Icon, label, value }: { icon: typeof Zap; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-line bg-surface-2/60 px-3 py-2">
      <Icon className="h-4 w-4 shrink-0 text-accent" />
      <div className="min-w-0">
        <p className="text-[10px] font-medium uppercase tracking-wider text-muted">{label}</p>
        <p className="truncate text-sm font-medium text-ink">{value}</p>
      </div>
    </div>
  );
}

export function OverviewSection({ analysis }: { analysis: RepositoryAnalysis }) {
  const { overview } = analysis;

  return (
    <section className="card animate-fade-up p-6 sm:p-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex items-start gap-4">
            <img
              src={overview.ownerAvatarUrl}
              alt={overview.owner}
              className="h-16 w-16 shrink-0 rounded-2xl border border-line"
              loading="lazy"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={overview.url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-display text-2xl font-bold tracking-tight text-ink transition-colors hover:text-accent sm:text-3xl"
                >
                  {overview.fullName}
                </a>
                {overview.isArchived ? <Badge variant="warning">Archived</Badge> : null}
                {overview.isFork ? <Badge>Fork</Badge> : null}
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                {overview.description ?? 'No description provided.'}
              </p>
              {overview.topics.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {overview.topics.slice(0, 10).map((topic) => (
                    <Tag key={topic} label={topic} />
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="shrink-0 rounded-2xl border border-accent/20 bg-accent-soft px-5 py-4 text-center lg:w-44">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-accent">Last commit</p>
          <p className="mt-1 font-display text-xl font-bold text-ink">{formatRelative(overview.pushedAt)}</p>
          <p className="mt-0.5 text-xs text-muted">{formatDate(overview.pushedAt)}</p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <MetaItem icon={GitBranch} label="Default branch" value={overview.defaultBranch} />
        <MetaItem icon={Scale} label="License" value={overview.license?.name ?? 'None'} />
        <MetaItem icon={BookOpen} label="Language" value={overview.primaryLanguage ?? '—'} />
        <MetaItem icon={CalendarDays} label="Created" value={formatDate(overview.createdAt)} />
        <MetaItem icon={Globe} label="Size" value={formatRepoSize(overview.size)} />
        <MetaItem icon={Home} label="Homepage" value={overview.homepageUrl ? 'View site' : '—'} />
      </div>
    </section>
  );
}
