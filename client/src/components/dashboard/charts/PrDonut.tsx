import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { PullRequestStats } from '@devpulse/shared';
import { usePalette } from '../../../hooks/usePalette';
import { ChartTooltip } from './ChartTooltip';

export function PrDonut({ stats }: { stats: PullRequestStats }) {
  const palette = usePalette();

  const data = [
    { name: 'Merged', value: stats.merged, color: palette.series[2] },
    { name: 'Open', value: stats.open, color: palette.series[3] },
    { name: 'Closed', value: stats.closed, color: palette.series[4] },
  ].filter((d) => d.value > 0);

  return (
    <div className="flex h-52 items-center gap-6">
      <div className="relative h-44 w-44 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius="64%"
              outerRadius="88%"
              paddingAngle={3}
              stroke="none"
              animationDuration={900}
            >
              {data.map((entry, i) => (
                <Cell key={i} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip valueFormatter={(v) => Number(v).toLocaleString()} />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-2xl font-bold text-ink">{stats.total.toLocaleString()}</span>
          <span className="text-[10px] uppercase tracking-wider text-muted">total PRs</span>
        </div>
      </div>
      <div className="space-y-2.5">
        {data.map((entry) => (
          <div key={entry.name} className="flex items-center gap-2 text-sm">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: entry.color }} />
            <span className="text-muted">{entry.name}</span>
            <span className="ml-auto font-semibold tabular-nums text-ink">{entry.value.toLocaleString()}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
