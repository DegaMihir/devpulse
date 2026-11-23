import type { ReactNode } from 'react';
import { Header } from './Header';
import { Logo } from './Logo';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-line/70 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <Logo />
          <p className="text-sm text-muted">Instant repository health analytics</p>
        </div>
      </footer>
    </div>
  );
}
