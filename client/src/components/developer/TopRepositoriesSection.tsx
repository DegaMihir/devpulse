import { ExternalLink, GitFork, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { DeveloperProfile } from '@devpulse/shared';
import { formatCompact, formatRelative } from '../../utils/format';
import { Badge } from '../ui/Badge';

export function TopRepositoriesSection({ profile }: { profile: DeveloperProfile }) {
  const repos = profile.topRepositories;
  if (repos.length === 0) {
    return (
      <div className="card animate-fade-up p-6 text-sm leading-relaxed text-muted">
        No public repositories found for this account.
      </div>
    );
  }

  return (
    <div className="grid animate-fade-up gap-4 md:grid-cols-2">
      {repos.map((repo) => (
        <div key={repo.fullName} className="card card-hover flex flex-col p-5">
          <div className="flex items-start justify-between gap-3">
            <Link
              to={`/repo/${repo.fullName}`}
              className="min-w-0 font-display text-base font-semibold text-ink transition-colors hover:text-accent"
            >
              <span className="truncate">{repo.fullName}</span>
            </Link>
            <a
              href={repo.url}
              target="_blank"
              rel="noreferrer"
              className="shrink-0 text-muted transition-colors hover:text-accent"
              aria-label={`Open ${repo.fullName} on GitHub`}
            >
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
          {repo.description ? (
            <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">{repo.description}</p>
          ) : null}
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
            {repo.language ? <Badge variant="default">{repo.language}</Badge> : null}
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Star className="h-3.5 w-3.5 text-amber" />
              {formatCompact(repo.stars)}
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <GitFork className="h-3.5 w-3.5" />
              {formatCompact(repo.forks)}
            </span>
            {repo.pushedAt ? <span className="ml-auto">Pushed {formatRelative(repo.pushedAt)}</span> : null}
          </div>
        </div>
      ))}
    </div>
  );
}
