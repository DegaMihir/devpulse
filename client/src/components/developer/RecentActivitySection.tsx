import { GitCommit, GitPullRequest, Package, Rocket } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { DeveloperProfile } from '@devpulse/shared';
import { formatDate, formatRelative } from '../../utils/format';
import { MetricCard } from '../ui/MetricCard';

export function RecentActivitySection({ profile }: { profile: DeveloperProfile }) {
  const { recentActivity } = profile;
  const commits = recentActivity.commitsLastYear;
  const prs = recentActivity.pullRequestsLastYear;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricCard
          icon={GitCommit}
          label="Commits (12 mo)"
          value={commits ?? '—'}
          sub={commits === null ? 'GitHub search unavailable' : 'public commits, trailing year'}
          tone="cyan"
          animate={false}
        />
        <MetricCard
          icon={GitPullRequest}
          label="Pull requests (12 mo)"
          value={prs ?? '—'}
          sub={prs === null ? 'GitHub search unavailable' : 'public PRs, trailing year'}
          tone="emerald"
          animate={false}
        />
        <MetricCard
          icon={Rocket}
          label="Active repos"
          value={recentActivity.updatedRepos.length}
          sub="most recently pushed"
          tone="amber"
        />
        <MetricCard
          icon={Package}
          label="Releases"
          value={recentActivity.releases.length}
          sub="from top-starred repos"
          tone="accent"
        />
      </div>

      <div className="grid animate-fade-up gap-5 lg:grid-cols-2">
        <div className="card p-6">
          <h3 className="font-display text-lg font-semibold text-ink">Recently updated repos</h3>
          {recentActivity.updatedRepos.length === 0 ? (
            <p className="mt-4 text-sm leading-relaxed text-muted">No recently pushed repositories found.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line/70">
              {recentActivity.updatedRepos.map((repo) => (
                <li key={repo.fullName} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <Link
                    to={`/repo/${repo.fullName}`}
                    className="min-w-0 truncate text-sm font-medium text-ink transition-colors hover:text-accent"
                  >
                    {repo.fullName}
                  </Link>
                  <span className="shrink-0 text-xs tabular-nums text-muted">
                    {repo.pushedAt ? formatRelative(repo.pushedAt) : '—'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card p-6">
          <h3 className="font-display text-lg font-semibold text-ink">Latest releases</h3>
          {recentActivity.releases.length === 0 ? (
            <p className="mt-4 text-sm leading-relaxed text-muted">
              No published releases found on their top-starred repositories.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-line/70">
              {recentActivity.releases.map((release) => (
                <li key={`${release.repo}-${release.tagName}`} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <a
                    href={release.url}
                    target="_blank"
                    rel="noreferrer"
                    className="min-w-0 truncate text-sm font-medium text-ink transition-colors hover:text-accent"
                  >
                    {release.repo} · <span className="text-accent">{release.tagName ?? 'release'}</span>
                  </a>
                  <span className="shrink-0 text-xs tabular-nums text-muted">
                    {release.publishedAt ? formatDate(release.publishedAt) : '—'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <p className="px-1 text-xs leading-relaxed text-muted">
        Commit and PR counts use GitHub search for <span className="font-medium">@{profile.username}</span>
        over the trailing 12 months and may be approximate.
      </p>
    </div>
  );
}
