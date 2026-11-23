import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface ChartCardProps {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}

/** Card shell for chart/section content with a heading row. */
export function ChartCard({ title, subtitle, right, children, className, bodyClassName }: ChartCardProps) {
  return (
    <section className={cn('card p-5 sm:p-6', className)}>
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
          {subtitle ? <p className="mt-0.5 text-sm text-muted">{subtitle}</p> : null}
        </div>
        {right ? <div className="flex items-center gap-2">{right}</div> : null}
      </header>
      <div className={cn('relative', bodyClassName)}>{children}</div>
    </section>
  );
}
