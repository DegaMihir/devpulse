import type { LucideIcon } from 'lucide-react';
import { cn } from '../../utils/cn';
import { AnimatedNumber } from './AnimatedNumber';

interface MetricCardProps {
  icon: LucideIcon;
  label: string;
  value: number | string;
  sub?: string;
  /** Color accent for the icon chip. */
  tone?: 'accent' | 'cyan' | 'emerald' | 'amber' | 'rose';
  /** Animate numeric values with a count-up. */
  animate?: boolean;
  className?: string;
}

const tones: Record<NonNullable<MetricCardProps['tone']>, string> = {
  accent: 'text-accent bg-accent-soft',
  cyan: 'text-cyan bg-cyan/10',
  emerald: 'text-emerald bg-emerald/10',
  amber: 'text-amber bg-amber/10',
  rose: 'text-rose bg-rose/10',
};

export function MetricCard({ icon: Icon, label, value, sub, tone = 'accent', animate = true, className }: MetricCardProps) {
  return (
    <div className={cn('card card-hover p-5', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-muted">{label}</p>
          <p className="mt-2 font-display text-3xl font-semibold text-ink tabular-nums">
            {typeof value === 'number' && animate ? (
              <AnimatedNumber value={value} />
            ) : (
              value.toLocaleString()
            )}
          </p>
          {sub ? <p className="mt-1.5 truncate text-xs text-muted">{sub}</p> : null}
        </div>
        <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', tones[tone])}>
          <Icon className="h-5 w-5" strokeWidth={2} />
        </span>
      </div>
    </div>
  );
}
