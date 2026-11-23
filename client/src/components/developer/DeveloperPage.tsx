import { useParams } from 'react-router-dom';
import { useDeveloper } from '../../hooks/useDeveloper';
import { ErrorState } from '../ui/ErrorState';
import { SectionHeading } from '../ui/SectionHeading';
import { DeveloperSkeleton } from './DeveloperSkeleton';
import { DeveloperOverviewSection } from './DeveloperOverviewSection';
import { DeveloperAiSection } from './DeveloperAiSection';
import { EngineeringProfileSection } from './EngineeringProfileSection';
import { TechBreakdownSection } from './TechBreakdownSection';
import { TopRepositoriesSection } from './TopRepositoriesSection';
import { RecentActivitySection } from './RecentActivitySection';
import { CodingHoursSection } from './CodingHoursSection';

const SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'ai', label: 'AI Summary' },
  { id: 'engineering', label: 'Engineering' },
  { id: 'tech', label: 'Tech stack' },
  { id: 'repos', label: 'Top repos' },
  { id: 'activity', label: 'Recent activity' },
  { id: 'rhythm', label: 'Coding hours' },
];

export function DeveloperPage() {
  const { username = '' } = useParams();
  const query = useDeveloper(username);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {query.isPending ? (
        <>
          <DeveloperSkeleton />
        </>
      ) : query.isError || !query.data ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <DeveloperContent profile={query.data} />
      )}
    </div>
  );
}

function DeveloperContent({ profile }: { profile: NonNullable<ReturnType<typeof useDeveloper>['data']> }) {
  const { meta, analyzedAt } = profile;

  return (
    <>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
            <span className="text-accent">@{profile.username}</span> · Developer profile
          </h1>
          <p className="mt-0.5 text-xs text-muted">
            Analyzed in {meta.fromCache ? 'cache' : `${(meta.elapsedMs / 1000).toFixed(1)}s`} · {meta.apiCalls} GitHub API calls
            {meta.fromCache ? ' · cached' : ''} · {new Date(analyzedAt).toLocaleTimeString()}
          </p>
        </div>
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
          <DeveloperOverviewSection profile={profile} />
        </section>

        <section id="ai" className="scroll-mt-32">
          <SectionHeading eyebrow="AI" title="What the data says" description="A plain-English read on this developer's public work." />
          <DeveloperAiSection profile={profile} />
        </section>

        <section id="engineering" className="scroll-mt-32">
          <SectionHeading
            eyebrow="Inference"
            title="Engineering profile"
            description="Estimated focus areas derived from public repo languages and topics — not a verified skill assessment."
          />
          <EngineeringProfileSection profile={profile} />
        </section>

        <section id="tech" className="scroll-mt-32">
          <SectionHeading eyebrow="Stack" title="Languages & frameworks" description="How often each technology shows up across their public repos." />
          <TechBreakdownSection profile={profile} />
        </section>

        <section id="repos" className="scroll-mt-32">
          <SectionHeading eyebrow="Portfolio" title="Top repositories" description="Ranked by a mix of star traction and recent activity." />
          <TopRepositoriesSection profile={profile} />
        </section>

        <section id="activity" className="scroll-mt-32">
          <SectionHeading eyebrow="Momentum" title="Recent activity" description="Public commits, pull requests and releases over the last year." />
          <RecentActivitySection profile={profile} />
        </section>

        <section id="rhythm" className="scroll-mt-32">
          <SectionHeading
            eyebrow="Rhythm"
            title="When they code"
            description="The day and hour of their latest public commits, in the time zone you choose."
          />
          <CodingHoursSection profile={profile} />
        </section>
      </div>
    </>
  );
}
