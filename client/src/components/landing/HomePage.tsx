import { Activity, FileText, Gauge, GitPullRequest, Sparkles, Users } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RepoSearchForm } from './RepoSearchForm';
import { DevSearchForm } from './DevSearchForm';

const features = [
  { icon: Gauge, title: 'Health score', text: 'A weighted 0-100 score covering activity, maintenance and docs.' },
  { icon: Sparkles, title: 'AI summary', text: 'A natural-language read on a repo or developer profile.' },
  { icon: GitPullRequest, title: 'Deep analytics', text: 'Issues, PRs, releases, contributors and commit velocity.' },
  { icon: Users, title: 'Community pulse', text: 'See who is contributing and whether momentum is growing.' },
  { icon: Activity, title: 'Live trends', text: 'Commit activity and resolution rates over the last year.' },
  { icon: FileText, title: 'PDF reports', text: 'Export the whole dashboard as a polished report.' },
];

const repoExamples = [
  { full: 'react/react', display: 'react/react' },
  { full: 'vercel/next.js', display: 'vercel/next.js' },
  { full: 'torvalds/linux', display: 'torvalds/linux' },
];

const devExamples = [
  { full: 'torvalds', display: 'torvalds' },
  { full: 'gaearon', display: 'gaearon' },
  { full: 'sindresorhus', display: 'sindresorhus' },
];

type Mode = 'repo' | 'developer';

export function HomePage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>('repo');
  const examples = mode === 'repo' ? repoExamples : devExamples;

  return (
    <div className="relative overflow-hidden">
      {/* Animated hero background */}
      <div className="pointer-events-none absolute inset-0">
        <div className="hero-grid absolute inset-0" />
        <div className="animate-pulse-glow absolute -top-32 left-1/2 h-[480px] w-[720px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(var(--hero-orb)/0.28),transparent)] blur-3xl" />
        <div className="animate-float-slow absolute top-40 right-[12%] hidden h-64 w-64 rounded-full bg-[radial-gradient(closest-side,rgb(var(--cyan)/0.16),transparent)] blur-3xl md:block" />
        <div className="animate-float-slow absolute top-72 left-[8%] hidden h-56 w-56 rounded-full bg-[radial-gradient(closest-side,rgb(var(--emerald)/0.12),transparent)] blur-3xl md:block" style={{ animationDelay: '-4s' }} />
      </div>

      {/* Hero */}
      <section className="relative mx-auto flex max-w-4xl flex-col items-center px-4 pb-20 pt-24 text-center sm:px-6 sm:pt-32">
        <div className="animate-fade-up rounded-full border border-line bg-surface/60 px-4 py-1.5 text-xs font-medium text-muted backdrop-blur-sm">
          <span className="mr-2 inline-block h-2 w-2 rounded-full bg-emerald align-middle" />
          Free · No sign-up · Analyzes public repos &amp; developer profiles
        </div>

        <h1 className="mt-6 animate-fade-up font-display text-5xl font-bold leading-[1.05] tracking-tight text-ink sm:text-7xl animate-delay-100">
          {mode === 'repo' ? (
            <>
              Your GitHub repos,
              <br />
              <span className="text-gradient">health-checked in seconds.</span>
            </>
          ) : (
            <>
              A developer&apos;s engineering footprint,
              <br />
              <span className="text-gradient">mapped in seconds.</span>
            </>
          )}
        </h1>

        <p className="mt-6 max-w-2xl animate-fade-up text-base leading-relaxed text-muted sm:text-lg animate-delay-200">
          {mode === 'repo'
            ? 'DevPulse turns 15 minutes of manual GitHub digging into one beautiful dashboard — health score, contributor analytics, issue & PR trends, and an AI-written summary.'
            : 'DevPulse maps a GitHub developer\u2019s public repos into an engineering profile — inferred focus areas, languages, frameworks, top projects and an AI-written read on their work.'}
        </p>

        {/* Mode toggle */}
        <div className="mt-8 flex animate-fade-up animate-delay-200 items-center rounded-full border border-line bg-surface/60 p-1 backdrop-blur-sm">
          <button
            onClick={() => setMode('repo')}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition-colors ${
              mode === 'repo' ? 'bg-accent text-white shadow-glow' : 'text-muted hover:text-ink'
            }`}
          >
            Repository
          </button>
          <button
            onClick={() => setMode('developer')}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition-colors ${
              mode === 'developer' ? 'bg-accent text-white shadow-glow' : 'text-muted hover:text-ink'
            }`}
          >
            Developer
          </button>
        </div>

        <div className="mt-6 w-full animate-fade-up animate-delay-300">
          {mode === 'repo' ? <RepoSearchForm /> : <DevSearchForm />}
        </div>

        <p className="mt-4 animate-fade-up text-sm text-muted animate-delay-400">
          Try{' '}
          {examples.map((example, i) => (
            <span key={example.full}>
              {i > 0 && ', '}
              <button
                onClick={() => navigate(mode === 'repo' ? `/repo/${example.full}` : `/developer/${example.full}`)}
                className="font-medium text-accent transition-colors hover:underline"
              >
                {example.display}
              </button>
            </span>
          ))}
        </p>
      </section>

      {/* Feature grid */}
      <section className="relative mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, text }, i) => (
            <div
              key={title}
              className="card card-hover animate-fade-up p-6"
              style={{ animationDelay: `${0.05 * i}s` }}
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold text-ink">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
