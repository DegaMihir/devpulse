import { useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { CompareResponse, RepositoryAnalysis } from '@devpulse/shared';
import { useCompare } from '../../hooks/useCompare';
import { usePalette } from '../../hooks/usePalette';
import { formatDate, formatRelative, formatWeekLabel } from '../../utils/format';
import { healthColor } from '../../utils/health';
import { ErrorState } from '../ui/ErrorState';
import { ChartTooltip } from '../dashboard/charts/ChartTooltip';
import { HealthGauge } from '../dashboard/HealthGauge';
import { Skeleton } from '../ui/Skeleton';
import { cn } from '../../utils/cn';

export function ComparePage() {
  const { ownerA = '', repoA = '', ownerB = '', repoB = '' } = useParams();
  const query = useCompare({ owner: ownerA, repo: repoA }, { owner: ownerB, repo: repoB });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {query.isPending ? (
        <CompareSkeleton />
      ) : query.isError || !query.data ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <CompareContent data={query.data} />
      )}
    </div>
  );
}

function CompareSkeleton() {
  return (
    <div className="animate-fade-in space-y-6">
      <Skeleton className="h-10 w-72" />
      <div className="grid gap-5 lg:grid-cols-2">
        {Array.from({ length: 2 }, (_, i) => (
          <div key={i} className="card p-6">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="mt-4 h-44 w-44 rounded-full" />
            <Skeleton className="mt-4 h-40 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

interface MetricRow {
  label: string;
  get: (r: RepositoryAnalysis) => { display: string; sort: number | null; higherBetter: boolean };
}

const METRICS: MetricRow[] = [
  { label: 'Stars', get: (r) => ({ display: r.overview.stars.toLocaleString(), sort: r.overview.stars, higherBetter: true }) },
  { label: 'Forks', get: (r) => ({ display: r.overview.forks.toLocaleString(), sort: r.overview.forks, higherBetter: true }) },
  { label: 'Watchers', get: (r) => ({ display: r.overview.watchers.toLocaleString(), sort: r.overview.watchers, higherBetter: true }) },
  { label: 'Open issues', get: (r) => ({ display: r.overview.openIssues.toLocaleString(), sort: r.overview.openIssues, higherBetter: false }) },
  { label: 'Contributors', get: (r) => ({ display: r.contributors.length.toLocaleString(), sort: r.contributors.length, higherBetter: true }) },
  {
    label: 'Active contributors (90d)',
    get: (r) => ({
      display: r.contributors.filter((c) => c.activeLast90Days).length.toLocaleString(),
      sort: r.contributors.filter((c) => c.activeLast90Days).length,
      higherBetter: true,
    }),
  },
  { label: 'Commits / week', get: (r) => ({ display: r.commitActivity.avgPerWeek.toString(), sort: r.commitActivity.avgPerWeek, higherBetter: true }) },
  { label: 'Releases', get: (r) => ({ display: r.releases.length.toLocaleString(), sort: r.releases.length, higherBetter: true }) },
  {
    label: 'Issue close rate',
    get: (r) => ({ display: `${Math.round(r.issues.closeRate * 100)}%`, sort: r.issues.closeRate, higherBetter: true }),
  },
  {
    label: 'PR merge rate',
    get: (r) => ({ display: `${Math.round(r.pullRequests.mergeRate * 100)}%`, sort: r.pullRequests.mergeRate, higherBetter: true }),
  },
  { label: 'Last commit', get: (r) => ({ display: formatRelative(r.overview.pushedAt), sort: null, higherBetter: true }) },
  { label: 'Created', get: (r) => ({ display: formatDate(r.overview.createdAt), sort: null, higherBetter: true }) },
];

function CompareContent({ data }: { data: CompareResponse }) {
  const { repoA: a, repoB: b } = data;

  return (
    <div className="animate-fade-in space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Repository comparison
        </h1>
        <p className="mt-1 text-sm text-muted">Side-by-side health of two public repositories.</p>
      </header>

      {/* Repo cards */}
      <div className="grid items-stretch gap-5 lg:grid-cols-[1fr_auto_1fr]">
        <RepoCard analysis={a} />
        <div className="hidden items-center justify-center lg:flex">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
            <ArrowRight className="h-5 w-5" />
          </span>
        </div>
        <RepoCard analysis={b} />
      </div>

      {/* Health comparison */}
      <div className="card p-6 sm:p-8">
        <h2 className="font-display text-lg font-semibold text-ink">Health score</h2>
        <div className="mt-6 grid gap-8 sm:grid-cols-2">
          <GaugeBlock analysis={a} />
          <GaugeBlock analysis={b} />
        </div>
      </div>

      {/* Metric table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-line bg-surface-2/60 text-left">
                <th className="px-6 py-3.5 font-medium text-muted">Metric</th>
                <th className="px-6 py-3.5 text-right font-semibold text-ink">{a.overview.fullName}</th>
                <th className="px-6 py-3.5 text-right font-semibold text-ink">{b.overview.fullName}</th>
              </tr>
            </thead>
            <tbody>
              {METRICS.map((row) => {
                const va = row.get(a);
                const vb = row.get(b);
                const winner =
                  va.sort !== null && vb.sort !== null && va.sort !== vb.sort
                    ? (va.sort > vb.sort) === va.higherBetter
                      ? 'a'
                      : 'b'
                    : null;
                return (
                  <tr key={row.label} className="border-b border-line/60 last:border-0">
                    <td className="px-6 py-3 text-muted">{row.label}</td>
                    <td className={cn('px-6 py-3 text-right font-medium tabular-nums', winner === 'a' ? 'font-bold text-accent' : 'text-ink')}>
                      {va.display}
                    </td>
                    <td className={cn('px-6 py-3 text-right font-medium tabular-nums', winner === 'b' ? 'font-bold text-accent' : 'text-ink')}>
                      {vb.display}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Language comparison */}
      <LanguageCompare a={a} b={b} />

      {/* Commit activity comparison */}
      <CommitCompare a={a} b={b} />
    </div>
  );
}

function RepoCard({ analysis }: { analysis: RepositoryAnalysis }) {
  const { overview } = analysis;
  return (
    <div className="card card-hover p-6">
      <div className="flex items-center gap-4">
        <img src={overview.ownerAvatarUrl} alt={overview.owner} className="h-14 w-14 rounded-2xl border border-line" loading="lazy" />
        <div className="min-w-0">
          <a
            href={overview.url}
            target="_blank"
            rel="noreferrer"
            className="font-display text-xl font-bold text-ink transition-colors hover:text-accent"
          >
            {overview.fullName}
          </a>
          <p className="mt-0.5 line-clamp-2 text-xs text-muted">{overview.description ?? 'No description.'}</p>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-3 text-center">
        <Stat label="Stars" value={overview.stars.toLocaleString()} />
        <Stat label="Forks" value={overview.forks.toLocaleString()} />
        <Stat label="Language" value={overview.primaryLanguage ?? '—'} />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface-2/60 px-2 py-2.5">
      <p className="text-[10px] font-medium uppercase tracking-wider text-muted">{label}</p>
      <p className="mt-0.5 truncate font-display text-sm font-semibold text-ink">{value}</p>
    </div>
  );
}

function GaugeBlock({ analysis }: { analysis: RepositoryAnalysis }) {
  const { overview, healthScore } = analysis;
  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-center font-display text-lg font-semibold text-ink">{overview.fullName}</p>
      <HealthGauge score={healthScore.score} size={170} />
      <div className="flex items-center gap-2 text-sm">
        <span className="font-semibold" style={{ color: healthColor(healthScore.score) }}>
          {healthScore.label}
        </span>
        <span className="text-muted">· {healthScore.stars} stars</span>
      </div>
    </div>
  );
}

function LanguageCompare({ a, b }: { a: RepositoryAnalysis; b: RepositoryAnalysis }) {
  const palette = usePalette();
  const names = Array.from(
    new Set([...a.languages, ...b.languages].map((l) => l.name)),
  ).slice(0, 6);
  const data = names.map((name) => ({
    name,
    [a.overview.name]: a.languages.find((l) => l.name === name)?.percentage ?? 0,
    [b.overview.name]: b.languages.find((l) => l.name === name)?.percentage ?? 0,
  }));

  return (
    <div className="card p-6">
      <h2 className="font-display text-lg font-semibold text-ink">Language mix (%)</h2>
      <div className="mt-4 h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
            <CartesianGrid stroke={palette.grid} strokeDasharray="4 4" vertical={false} />
            <XAxis dataKey="name" tick={{ fill: palette.muted, fontSize: 11 }} tickLine={false} axisLine={{ stroke: palette.grid }} />
            <YAxis tick={{ fill: palette.muted, fontSize: 11 }} tickLine={false} axisLine={false} width={36} />
            <Tooltip content={<ChartTooltip valueFormatter={(v) => `${v}%`} />} cursor={{ fill: palette.cursor }} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey={a.overview.name} fill={palette.series[0]} radius={[4, 4, 0, 0]} maxBarSize={28} />
            <Bar dataKey={b.overview.name} fill={palette.series[1]} radius={[4, 4, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function CommitCompare({ a, b }: { a: RepositoryAnalysis; b: RepositoryAnalysis }) {
  const palette = usePalette();
  const maxLen = Math.max(a.commitActivity.weeks.length, b.commitActivity.weeks.length);
  const data = Array.from({ length: maxLen }, (_, i) => {
    const wa = a.commitActivity.weeks[i];
    const wb = b.commitActivity.weeks[i];
    return {
      weekStart: wa?.weekStart ?? wb?.weekStart ?? '',
      [a.overview.name]: wa?.commits ?? 0,
      [b.overview.name]: wb?.commits ?? 0,
    };
  });

  return (
    <div className="card p-6">
      <h2 className="font-display text-lg font-semibold text-ink">Weekly commit velocity</h2>
      <div className="mt-4 h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
            <defs>
              <linearGradient id="cmpA" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={palette.series[0]} stopOpacity={0.4} />
                <stop offset="100%" stopColor={palette.series[0]} stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="cmpB" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={palette.series[1]} stopOpacity={0.4} />
                <stop offset="100%" stopColor={palette.series[1]} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke={palette.grid} strokeDasharray="4 4" vertical={false} />
            <XAxis
              dataKey="weekStart"
              tickFormatter={(iso: string) => formatWeekLabel(iso)}
              tick={{ fill: palette.muted, fontSize: 11 }}
              tickLine={false}
              axisLine={{ stroke: palette.grid }}
              minTickGap={32}
            />
            <YAxis tick={{ fill: palette.muted, fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} width={40} />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: palette.cursor }} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Area type="monotone" dataKey={a.overview.name} stroke={palette.series[0]} strokeWidth={2} fill="url(#cmpA)" animationDuration={900} />
            <Area type="monotone" dataKey={b.overview.name} stroke={palette.series[1]} strokeWidth={2} fill="url(#cmpB)" animationDuration={900} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
