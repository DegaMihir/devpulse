import { Sun } from 'lucide-react';
import { useTheme, type Theme } from '../../context/ThemeContext';
import { cn } from '../../utils/cn';

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <div
      role="group"
      aria-label="Theme"
      className="inline-flex items-center rounded-full border border-line bg-surface-2 p-1"
    >
      <ThemeButton active={!isDark} theme="light" onClick={() => setTheme('light')} label="Light theme">
        <Sun className="h-4 w-4" />
      </ThemeButton>
      <ThemeButton active={isDark} theme="dark" onClick={() => setTheme('dark')} label="Dark theme">
        <MoonWithStars className="h-5 w-5" />
      </ThemeButton>
    </div>
  );
}

function MoonWithStars({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* crescent moon */}
      <path d="M21 13.2A8.5 8.5 0 1 1 10.8 3a6.6 6.6 0 0 0 10.2 10.2Z" />
      {/* three stars above */}
      <path d="M5.6 4.4l.7 1.7 1.7.7-1.7.7-.7 1.7-.7-1.7-1.7-.7 1.7-.7.7-1.7Z" fill="currentColor" stroke="none" />
      <path d="M12.6 2l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6.6-1.4Z" fill="currentColor" stroke="none" />
      <path d="M18.6 5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6.6-1.4Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

function ThemeButton({
  active,
  theme,
  onClick,
  label,
  children,
}: {
  active: boolean;
  theme: Theme;
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className={cn(
        'flex h-7 w-7 items-center justify-center rounded-full transition-colors',
        active
          ? theme === 'dark'
            ? 'bg-accent text-white shadow-md'
            : 'bg-amber-400 text-black shadow-md'
          : 'text-muted hover:text-ink',
      )}
    >
      {children}
    </button>
  );
}
