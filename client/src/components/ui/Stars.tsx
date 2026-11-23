import { Star } from 'lucide-react';
import { cn } from '../../utils/cn';

interface StarsProps {
  count: number;
  className?: string;
}

/** 1-5 star rating with the accent color. */
export function Stars({ count, className }: StarsProps) {
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)} aria-label={`${count} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          className={cn('h-4 w-4', i < count ? 'fill-amber text-amber' : 'text-line-strong')}
          strokeWidth={1.5}
        />
      ))}
    </span>
  );
}
