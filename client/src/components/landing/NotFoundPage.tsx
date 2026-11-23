import { SearchX } from 'lucide-react';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-7xl flex-col items-center justify-center px-4 py-24 text-center sm:px-6">
      <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-accent-soft text-accent">
        <SearchX className="h-9 w-9" />
      </div>
      <h1 className="mt-6 font-display text-3xl font-bold tracking-tight text-ink">Page not found</h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
        The page you're looking for doesn't exist or has moved.
      </p>
      <Link
        to="/"
        className="mt-8 inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-strong"
      >
        Back to home
      </Link>
    </div>
  );
}
