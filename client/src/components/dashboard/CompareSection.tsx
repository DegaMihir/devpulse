import { useCallback, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { GitCompareArrows, Search } from 'lucide-react';
import type { RepositoryAnalysis } from '@devpulse/shared';

const REPO_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,99}$/;

export function CompareSection({ analysis }: { analysis: RepositoryAnalysis }) {
  const navigate = useNavigate();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = useCallback(
    (event: FormEvent) => {
      event.preventDefault();
      const trimmed = value.trim();
      const parts = trimmed.split('/');
      if (parts.length !== 2 || !REPO_RE.test(parts[1] ?? '') || !/^[a-zA-Z0-9]/.test(parts[0] ?? '')) {
        setError('Use "owner/repo" format, e.g. vercel/next.js');
        return;
      }
      const { owner, name } = analysis.overview;
      setError(null);
      navigate(`/compare/${owner}/${name}/${parts[0]}/${parts[1]}`);
    },
    [value, navigate, analysis.overview],
  );

  return (
    <section className="card animate-fade-up p-6 sm:p-8">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <GitCompareArrows className="h-5 w-5" />
          </span>
          <div>
            <h3 className="font-display text-xl font-semibold text-ink">Compare repositories</h3>
            <p className="mt-1 text-sm text-muted">
              See how {analysis.overview.fullName} stacks up against another repo — health score, stars, contributors, languages and more.
            </p>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="w-full max-w-md">
          <div className="glass flex items-center gap-2 rounded-full p-1">
            <Search className="ml-3 h-4 w-4 shrink-0 text-muted" />
            <input
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Second repo — e.g. vuejs/core"
              spellCheck={false}
              className="min-w-0 flex-1 bg-transparent py-2 text-sm font-medium text-ink placeholder:text-muted/70 focus:outline-none"
            />
            <button
              type="submit"
              className="shrink-0 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-strong"
            >
              Compare
            </button>
          </div>
          {error ? <p className="mt-2 px-4 text-xs font-medium text-rose">{error}</p> : null}
        </form>
      </div>
    </section>
  );
}
