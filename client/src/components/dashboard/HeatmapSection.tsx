import type { RepositoryAnalysis, HeatmapDay } from '@devpulse/shared';
import { usePalette } from '../../hooks/usePalette';
import { ChartCard } from '../ui/ChartCard';
import { cn } from '../../utils/cn';

function levelAlpha(count: number): number {
  if (count === 0) return 0.1;
  if (count === 1) return 0.35;
  if (count === 2) return 0.55;
  if (count === 3) return 0.8;
  return 1;
}

const WEEKDAY_LABELS = ['Mon', 'Wed', 'Fri'];

export function HeatmapSection({ analysis }: { analysis: RepositoryAnalysis }) {
  const palette = usePalette();
  const { heatmap } = analysis;
  const totalCommits = heatmap.reduce((acc, week) => acc + week.total, 0);

  return (
    <ChartCard
      title="Contribution heatmap"
      subtitle={
        heatmap.length > 0
          ? `${totalCommits.toLocaleString()} commits in the last ${heatmap.length} weeks (day-level counts are approximated from weekly totals)`
          : 'Contribution data unavailable'
      }
    >
      {heatmap.length > 0 ? (
        <div className="overflow-x-auto pb-1">
          <div className="inline-flex min-w-full gap-1">
            <div className="mr-1 flex flex-col justify-around gap-[3px] text-[9px] text-muted">
              {WEEKDAY_LABELS.map((label) => (
                <span key={label} className="leading-3">{label}</span>
              ))}
            </div>
            <div className="flex gap-[3px]">
              {heatmap.map((week, weekIndex) => (
                <div key={week.weekStart} className="flex flex-col gap-[3px]">
                  {week.days.map((day: HeatmapDay) => (
                    <Cell key={day.date} day={day} color={palette.series[0]} weekIndex={weekIndex} />
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] text-muted">
            <span>Less</span>
            {[0, 1, 2, 3, 4].map((level) => (
              <span
                key={level}
                className="h-3 w-3 rounded-[3px]"
                style={{ background: palette.series[0], opacity: levelAlpha(level === 0 ? 0 : level) }}
              />
            ))}
            <span>More</span>
          </div>
        </div>
      ) : (
        <p className="py-10 text-center text-sm text-muted">No heatmap data available for this repository.</p>
      )}
    </ChartCard>
  );
}

function Cell({ day, color, weekIndex }: { day: HeatmapDay; color: string; weekIndex: number }) {
  return (
    <div
      title={`${new Date(day.date).toDateString()}: ${day.count} commit${day.count === 1 ? '' : 's'}`}
      className={cn('h-3 w-3 rounded-[3px] transition-transform hover:scale-125')}
      style={{
        background: color,
        opacity: day.count === 0 ? 0.08 : levelAlpha(day.count),
        animation: `fade-in 0.6s ease-out both`,
        animationDelay: `${Math.min(weekIndex * 4, 1200)}ms`,
      }}
    />
  );
}
