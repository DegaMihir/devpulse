import { useCallback, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { parseRepoInput } from '../../utils/repoFormat';

export function RepoSearchForm({ autoFocus = false }: { autoFocus?: boolean }) {
  const navigate = useNavigate();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = useCallback(
    (event: FormEvent) => {
      event.preventDefault();
      const parsed = parseRepoInput(value);
      if ('error' in parsed) {
        setError(parsed.error);
        inputRef.current?.focus();
        return;
      }
      setError(null);
      navigate(`/repo/${parsed.owner}/${parsed.repo}`);
    },
    [value, navigate],
  );

  return (
    <form onSubmit={handleSubmit} noValidate className="mx-auto w-full max-w-xl">
      <div className="glass flex flex-col gap-1 rounded-2xl p-1.5 sm:flex-row sm:items-center sm:rounded-full sm:p-1.5">
        <label htmlFor="repo-input" className="sr-only">
          GitHub repository (owner/repo)
        </label>
        <div className="flex flex-1 items-center gap-3 px-3.5 py-2">
          <Search className="h-5 w-5 shrink-0 text-muted" />
          <input
            ref={inputRef}
            id="repo-input"
            type="text"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              if (error) setError(null);
            }}
            onFocus={(e) => {
              if (!value) e.target.select();
            }}
            autoFocus={autoFocus}
            placeholder="owner/repository — e.g. react/react"
            spellCheck={false}
            className="w-full bg-transparent font-display text-base font-medium text-ink placeholder:text-muted/70 focus:outline-none sm:text-lg"
          />
        </div>
        <button
          type="submit"
          className="group inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 font-semibold text-white shadow-glow transition-all duration-300 hover:bg-accent-strong sm:rounded-full sm:py-2.5"
        >
          Analyze
          <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
        </button>
      </div>
      {error ? <p className="mt-2.5 px-4 text-sm font-medium text-rose">{error}</p> : null}
    </form>
  );
}
