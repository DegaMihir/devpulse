import type { HealthScore } from '@devpulse/shared';

/** Hex colors that read well on both themes. */
export function healthColor(score: number): string {
  if (score >= 75) return '#10B981';
  if (score >= 50) return '#F59E0B';
  return '#F43F5E';
}

export function healthColorCss(score: number): string {
  if (score >= 75) return 'var(--emerald)';
  if (score >= 50) return 'var(--amber)';
  return 'var(--rose)';
}

/** Short human take on a health score, e.g. "90/100 — Excellent". */
export function healthBadgeText(score: HealthScore): string {
  return `${score.score}/100`;
}

export function starCount(score: HealthScore): number {
  return score.stars;
}
