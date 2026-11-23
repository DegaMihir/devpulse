import { Link } from 'react-router-dom';

export function Logo({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const text = size === 'lg' ? 'text-2xl' : 'text-lg';
  return (
    <Link to="/" className="group inline-flex items-center gap-2.5">
      <span className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-accent to-cyan shadow-glow">
        <span className="font-display text-lg font-bold leading-none text-white">D</span>
      </span>
      <span className={`font-display ${text} font-semibold tracking-tight text-ink`}>
        Dev<span className="text-accent">Pulse</span>
      </span>
    </Link>
  );
}
