import { useParams } from 'react-router-dom';
import { Eye, GitFork, Inbox, Package, Star, Users } from 'lucide-react';
import { useRepository } from '../../hooks/useRepository';
import { formatCompact } from '../../utils/format';
import { ErrorState } from '../ui/ErrorState';
import { MetricCard } from '../ui/MetricCard';
import { DashboardSkeleton } from './DashboardSkeleton';
import { OverviewSection } from './OverviewSection';
import { HealthScoreSection } from './HealthScoreSection';
import { HealthTrendSection } from './HealthTrendSection';
import { SignalsSection } from './SignalsSection';
import { AiSummarySection, StrengthsWeaknesses } from './AiSummarySection';
import { ContributorSection } from './ContributorSection';
import { LanguageSection } from './LanguageSection';
import { CommitActivitySection } from './CommitActivitySection';
import { IssuesSection } from './IssuesSection';
import { PullRequestsSection } from './PullRequestsSection';
import { ReleasesSection } from './ReleasesSection';
import { TimelineSection } from './TimelineSection';
import { HeatmapSection } from './HeatmapSection';
import { CompareSection } from './CompareSection';
import { ExportButton } from './ExportButton';
import { SectionHeading } from '../ui/SectionHeading';

const SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'health', label: 'Health' },
  { id: 'trend', label: 'Trend' },
  { id: 'signals', label: 'Signals' },
  { id: 'ai', label: 'AI Summary' },
  { id: 'contributors', label: 'Contributors' },
  { id: 'languages', label: 'Languages' },
  { id: 'commits', label: 'Commits' },
  { id: 'issues', label: 'Issues' },
  { id: 'prs', label: 'Pull requests' },
  { id: 'releases', label: 'Releases' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'heatmap', label: 'Activity' },
];

export function DashboardPage() {
  const { owner = '', repo = '' } = useParams();
  const query = useRepository(owner, repo);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {query.isPending ? (
        <>
          <PageHeading />
          <DashboardSkeleton />
        </>
      ) : query.isError || !query.data ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <DashboardContent analysis={query.data} owner={owner} repo={repo} />
      )}
    </div>
  );
}

function PageHeading() {
  return (
    <div className="mb-5 flex items-center justify-between">
      <h1 className="font-display text-2xl font-bold text-ink">Repository dashboard</h1>
    </div>
  );
}

function DashboardContent({ analysis, owner, repo }: { analysis: NonNullable<ReturnType<typeof useRepository>['data']>; owner: string; repo: string }) {
  const { overview, meta } = analysis;

  return (
    <>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
            {overview.owner}/<span className="text-accent">{overview.name}</span>
          </h1>
          <p className="mt-0.5 text-xs text-muted">
            Analyzed in {meta.fromCache ? 'cache' : `${(meta.elapsedMs / 1000).toFixed(1)}s`} · {meta.apiCalls} GitHub API calls
            {meta.fromCache ? ' · cached' : ''} · {new Date(analysis.analyzedAt).toLocaleTimeString()}
          </p>
        </div>
        <ExportButton owner={owner} repo={repo} />
      </div>

      <nav className="sticky top-16 z-30 -mx-4 mb-6 border-y border-line/70 bg-bg/80 px-4 py-2.5 backdrop-blur-xl">
        <div className="flex gap-1.5 overflow-x-auto scrollbar-thin">
          {SECTIONS.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className="shrink-0 rounded-full border border-transparent px-3.5 py-1.5 text-xs font-medium text-muted transition-colors hover:border-line hover:bg-surface-2 hover:text-ink"
            >
              {section.label}
            </a>
          ))}
        </div>
      </nav>

      <div className="space-y-6">
        <section id="overview" className="scroll-mt-32">
          <OverviewSection analysis={analysis} />
        </section>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
          <MetricCard icon={Star} label="Stars" value={overview.stars} sub={`${formatCompact(overview.stars)} rating`} tone="amber" />
          <MetricCard icon={GitFork} label="Forks" value={overview.forks} tone="cyan" />
          <MetricCard icon={Eye} label="Watchers" value={overview.watchers} tone="accent" />
          <MetricCard icon={Inbox} label="Open issues" value={overview.openIssues} tone="rose" />
          <MetricCard icon={Users} label="Contributors" value={analysis.contributors.length} tone="emerald" />
          <MetricCard icon={Package} label="Releases" value={analysis.releases.length} tone="accent" />
        </div>

        <section id="health" className="scroll-mt-32">
          <SectionHeading eyebrow="Score" title="Repository health" />
          <HealthScoreSection analysis={analysis} />
        </section>

        <section id="trend" className="scroll-mt-32">
          <HealthTrendSection owner={owner} repo={repo} analysis={analysis} />
        </section>

        <section id="signals" className="scroll-mt-32">
          <SignalsSection analysis={analysis} />
        </section>

        <section id="ai" className="scroll-mt-32">
          <SectionHeading eyebrow="AI" title="What the data says" />
          <AiSummarySection analysis={analysis} />
          <div className="mt-5">
            <StrengthsWeaknesses analysis={analysis} />
          </div>
        </section>

        <section id="contributors" className="scroll-mt-32">
          <SectionHeading eyebrow="People" title="Who is building this" />
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <ContributorSection analysis={analysis} />
            </div>
            <div id="languages" className="scroll-mt-32">
              <LanguageSection analysis={analysis} />
            </div>
          </div>
        </section>

        <section id="commits" className="scroll-mt-32">
          <SectionHeading eyebrow="Velocity" title="Commit activity" />
          <CommitActivitySection analysis={analysis} />
        </section>

        <div className="grid gap-5 lg:grid-cols-2">
          <section id="issues" className="scroll-mt-32">
            <IssuesSection analysis={analysis} />
          </section>
          <section id="prs" className="scroll-mt-32">
            <PullRequestsSection analysis={analysis} />
          </section>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <section id="releases" className="scroll-mt-32">
            <ReleasesSection analysis={analysis} />
          </section>
          <section id="timeline" className="scroll-mt-32">
            <TimelineSection analysis={analysis} />
          </section>
        </div>

        <section id="heatmap" className="scroll-mt-32">
          <SectionHeading eyebrow="Activity" title="Contribution heatmap" />
          <HeatmapSection analysis={analysis} />
        </section>

        <CompareSection analysis={analysis} />
      </div>
    </>
  );
}
