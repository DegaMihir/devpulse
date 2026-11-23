import { CalendarDays, GitFork, Github, MapPin, Star, UserRound, Users } from 'lucide-react';
import type { DeveloperProfile } from '@devpulse/shared';
import { MetricCard } from '../ui/MetricCard';
import { formatCompact, formatDate } from '../../utils/format';
import { Tag } from '../ui/Tag';

export function DeveloperOverviewSection({ profile }: { profile: DeveloperProfile }) {
  const { engineeringProfile } = profile;

  return (
    <>
      <div className="card animate-fade-up p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            <img
              src={profile.avatarUrl}
              alt={profile.username}
              loading="lazy"
              className="h-20 w-20 shrink-0 rounded-2xl border border-line bg-surface-2 object-cover"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="font-display text-2xl font-semibold text-ink">
                  {profile.name ?? profile.username}
                </h2>
                <a
                  href={profile.profileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-medium text-accent transition-colors hover:underline"
                >
                  @{profile.username}
                </a>
              </div>
              {profile.bio ? <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted">{profile.bio}</p> : null}
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
                {profile.company ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5" />
                    {profile.company}
                  </span>
                ) : null}
                {profile.location ? (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" />
                    {profile.location}
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5" />
                  Joined {formatDate(profile.createdAt)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <a
              href={profile.profileUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-line px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-accent/40 hover:text-accent"
            >
              <Github className="h-4 w-4" />
              View on GitHub
            </a>
            {engineeringProfile[0] ? (
              <Tag label={`Focus: ${engineeringProfile[0].name}`} className="px-4 py-2 text-sm" />
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricCard icon={Users} label="Followers" value={profile.followers} tone="accent" />
        <MetricCard icon={UserRound} label="Following" value={profile.following} tone="cyan" />
        <MetricCard icon={GitFork} label="Public repos" value={profile.publicRepoCount} tone="emerald" />
        <MetricCard icon={Star} label="Total stars" value={formatCompact(profile.totalStars)} sub={`${profile.totalStars.toLocaleString()} across public repos`} tone="amber" animate={false} />
      </div>
    </>
  );
}
