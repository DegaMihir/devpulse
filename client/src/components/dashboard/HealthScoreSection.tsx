import type { RepositoryAnalysis } from '@devpulse/shared';
import { healthColor } from '../../utils/health';
import { ChartCard } from '../ui/ChartCard';
import { Badge } from '../ui/Badge';
import { Stars } from '../ui/Stars';
import { HealthGauge } from './HealthGauge';

export function HealthScoreSection({ analysis }: { analysis: RepositoryAnalysis }) {
  const { healthScore } = analysis;

  return (
    <ChartCard title="Repository health score" subtitle="Weighted composite of six maintenance signals">
      <div className="grid gap-8 md:grid-cols-[auto_1fr]">
        <div className="flex flex-col items-center gap-4">
          <HealthGauge score={healthScore.score} />
          <div className="flex flex-col items-center gap-1.5">
            <Badge variant={healthScore.score >= 75 ? 'success' : healthScore.score >= 50 ? 'warning' : 'danger'}>
              {healthScore.label}
            </Badge>
            <Stars count={healthScore.stars} />
          </div>
        </div>

        <div className="space-y-3.5">
          {healthScore.components.map((component) => {
            const color = healthColor(component.score);
            return (
              <div key={component.key}>
                <div className="mb-1 flex items-baseline justify-between gap-3">
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-semibold text-ink">{component.label}</span>
                    <span className="text-xs text-muted">{Math.round(component.weight * 100)}% weight</span>
                  </div>
                  <span className="text-sm font-bold tabular-nums" style={{ color }}>
                    {component.score}/100
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-line/50">
                  <div
                    className="h-full rounded-full transition-all duration-1000"
                    style={{ width: `${component.score}%`, background: color }}
                  />
                </div>
                <p className="mt-1 text-xs text-muted">{component.detail}</p>
              </div>
            );
          })}
          <p className="border-t border-line pt-3 text-xs leading-relaxed text-muted">{healthScore.summary}</p>
        </div>
      </div>
    </ChartCard>
  );
}
