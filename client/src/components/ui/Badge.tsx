import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

type BadgeVariant = 'default' | 'accent' | 'success' | 'warning' | 'danger' | 'outline';

const variants: Record<BadgeVariant, string> = {
  default: 'bg-surface-2 text-muted border-line',
  accent: 'bg-accent-soft text-accent border-accent/30',
  success: 'bg-emerald/10 text-emerald border-emerald/30',
  warning: 'bg-amber/10 text-amber border-amber/30',
  danger: 'bg-rose/10 text-rose border-rose/30',
  outline: 'bg-transparent text-muted border-line-strong',
};

export interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

export function Badge({ variant = 'default', children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-5',
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
