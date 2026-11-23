import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, EyeOff, GitFork, House, Loader2, PlugZap, ServerCrash, SearchX } from 'lucide-react';
import { ApiClientError } from '../../services/api';

interface ErrorStateProps {
  error: unknown;
  /** Custom title that overrides the mapped one. */
  title?: string;
  onRetry?: () => void;
  actions?: ReactNode;
  className?: string;
}

function mapError(error: unknown): { title: string; message: string; icon: ReactNode } {
  if (!(error instanceof ApiClientError)) {
    return {
      title: 'Unexpected error',
      message: 'Something went wrong while loading this page. Please try again.',
      icon: <ServerCrash className="h-8 w-8" />,
    };
  }

  const common = {
    VALIDATION: {
      title: 'Invalid repository format',
      message: 'Check the spelling — repositories look like "owner/repo", e.g. react/react.',
      icon: <SearchX className="h-8 w-8" />,
    },
    NOT_FOUND: {
      title: 'Repository not found',
      message: "We couldn't find that repository on GitHub. Double-check the owner and repository name.",
      icon: <SearchX className="h-8 w-8" />,
    },
    PRIVATE: {
      title: 'Repository is private',
      message: 'DevPulse can only analyze public repositories.',
      icon: <EyeOff className="h-8 w-8" />,
    },
    RATE_LIMITED: {
      title: 'Rate limit reached',
      message: 'GitHub is rate-limiting requests. Add a GITHUB_TOKEN to the server .env, or wait a bit and retry.',
      icon: <PlugZap className="h-8 w-8" />,
    },
    NETWORK: {
      title: 'Cannot reach the API',
      message: 'The DevPulse server is not responding. Make sure it is running and try again.',
      icon: <ServerCrash className="h-8 w-8" />,
    },
  } as const;

  const mapped = common[error.code as keyof typeof common];
  if (mapped) return { title: mapped.title, message: mapped.message, icon: mapped.icon };

  return {
    title: 'Something went wrong',
    message: error.message || 'Please try again.',
    icon: <AlertTriangle className="h-8 w-8" />,
  };
}

/** Friendly, branded error panel with an optional retry action. */
export function ErrorState({ error, title, onRetry, actions, className }: ErrorStateProps) {
  const { title: mappedTitle, message, icon } = mapError(error);

  return (
    <div className={`card flex animate-scale-in flex-col items-center justify-center px-6 py-16 text-center ${className ?? ''}`}>
      <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-rose/10 text-rose">{icon}</div>
      <h3 className="mt-5 font-display text-xl font-semibold text-ink">{title ?? mappedTitle}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{message}</p>
      {(onRetry || actions) && (
        <div className="mt-6 flex items-center gap-3">
          {actions}
          {onRetry ? (
            <button
              onClick={onRetry}
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-strong"
            >
              <GitFork className="h-4 w-4" />
              Try again
            </button>
          ) : null}
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl border border-line px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-line-strong hover:text-accent"
          >
            <House className="h-4 w-4" />
            Return to home
          </Link>
        </div>
      )}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={`h-5 w-5 animate-spin text-accent ${className ?? ''}`} />;
}
