import { cn } from '../../utils/cn';

export function Tag({ label, className }: { label: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border border-line bg-surface-2 px-2 py-0.5 text-xs font-medium text-muted transition-colors hover:border-accent/40 hover:text-ink',
        className,
      )}
    >
      {label}
    </span>
  );
}
