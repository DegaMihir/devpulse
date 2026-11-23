import type { HealthHistory, RepositoryAnalysis } from '@devpulse/shared';
import { useHealthHistory } from '../../hooks/useHealthHistory';
import { healthColor } from '../../utils/health';
import { ChartCard } from '../ui/ChartCard';
import { HealthTrendChart } from './charts/HealthTrendChart';

const dayLabel = (iso: string) => new Date(iso).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' });

function ChangeBadge({ history }: { history: HealthHistory }) {
  const { points } = history;
  if (points.length < 2) return null;
  const delta = points[points.length - 1].score - points[0].score;
  const color = delta > 0 ? '#10B981' : delta < 0 ? '#F43F5E' : undefined;
  const sign = delta > 0 ? '+' : '';
  return (
    <span
      className="rounded-full border border-line bg-surface-2 px-3 py-1 text-xs font-semibold tabular-nums"
      style={color ? { color } : undefined}
    >
      {delta === 0 ? 'No change' : `${sign}${delta} pts`} since {dayLabel(points[0].takenAt)}
    </span>
  );
}

function Message({ children }: { children: React.ReactNode }) {
  return <p className="py-10 text-center text-sm text-muted">{children}</p>;
}

export function HealthTrendSection({ owner, repo, analysis }: { owner: string; repo: string; analysis: RepositoryAnalysis }) {
  const query = useHealthHistory(owner, repo, analysis.analyzedAt);
  const history = query.data;
  const points = history?.points ?? [];
  const latest = points[points.length - 1];

  let subtitle = 'How this repository’s score changes each time DevPulse analyses it.';
  if (history?.available && points.length > 0) {
    subtitle = `${points.length} snapshot${points.length === 1 ? '' : 's'} saved since ${dayLabel(points[0].takenAt)}`;
  }

  return (
    <ChartCard title="Health over time" subtitle={subtitle} right={history ? <ChangeBadge history={history} /> : null}>
      {query.isPending ? (
        <Message>Loading history…</Message>
      ) : query.isError || !history ? (
        <Message>History is unavailable right now.</Message>
      ) : !history.available ? (
        <Message>Health history is switched off on this server.</Message>
      ) : points.length < 2 ? (
        <div className="py-8 text-center">
          {latest ? (
            <p className="font-display text-4xl font-bold tabular-nums" style={{ color: healthColor(latest.score) }}>
              {latest.score}
              <span className="text-lg font-medium text-muted">/100</span>
            </p>
          ) : null}
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Tracking has started for {history.repo}. Analyse it again on another day and the trend line appears here.
          </p>
        </div>
      ) : (
        <HealthTrendChart data={points} />
      )}
    </ChartCard>
  );
}
