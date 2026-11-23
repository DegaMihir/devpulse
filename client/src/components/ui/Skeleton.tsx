import { cn } from '../../utils/cn';

interface SkeletonProps {
  className?: string;
}

/** Branded shimmer block used to build layout-shaped loading skeletons. */
export function Skeleton({ className }: SkeletonProps) {
  return <div className={cn('shimmer rounded-lg bg-line/60', className)} aria-hidden="true" />;
}
