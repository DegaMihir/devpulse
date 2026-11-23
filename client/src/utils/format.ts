/** Formatting helpers shared across the dashboard UI. */

export function formatCompact(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return value.toLocaleString();
}

export function formatNumber(value: number): string {
  return value.toLocaleString();
}

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

/** Live relative time, e.g. "2 hours ago", "3 days ago". */
export function formatRelative(iso: string | null): string {
  if (!iso) return '—';
  const deltaMs = new Date(iso).getTime() - Date.now();
  const abs = Math.abs(deltaMs);
  const minutes = Math.round(deltaMs / 60_000);
  const hours = Math.round(deltaMs / 3_600_000);
  const days = Math.round(deltaMs / 86_400_000);

  if (abs < 60_000) return 'just now';
  if (abs < 3_600_000) return rtf.format(minutes, 'minute');
  if (abs < 86_400_000) return rtf.format(hours, 'hour');
  if (abs < 31 * 86_400_000) return rtf.format(days, 'day');
  if (abs < 365 * 86_400_000) return rtf.format(Math.round(days / 30), 'month');
  return rtf.format(Math.round(days / 365), 'year');
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** Human-friendly duration from an hour count. */
export function formatDurationHours(hours: number | null): string {
  if (hours === null) return '—';
  if (hours < 1) return `${Math.round(hours * 60)} min`;
  if (hours < 48) return `${Math.round(hours)} hours`;
  const days = Math.round((hours / 24) * 10) / 10;
  return `${days} days`;
}

/** Repo size in KB/MB. */
export function formatRepoSize(kb: number): string {
  if (kb >= 1024 * 1024) return `${(kb / (1024 * 1024)).toFixed(1)} GB`;
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${kb.toLocaleString()} KB`;
}

/** Week label for chart axes: "Mar 4" */
export function formatWeekLabel(iso: string): string {
  return new Date(iso).toLocaleDateString('en', { month: 'short', day: 'numeric' });
}
