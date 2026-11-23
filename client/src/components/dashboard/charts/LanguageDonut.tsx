import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { LanguageShare } from '@devpulse/shared';
import { usePalette } from '../../../hooks/usePalette';
import { ChartTooltip } from './ChartTooltip';

export function LanguageDonut({ data }: { data: LanguageShare[] }) {
  const palette = usePalette();

  return (
    <div className="flex flex-col gap-4">
      <div className="relative h-56">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="percentage"
              nameKey="name"
              innerRadius="68%"
              outerRadius="92%"
              paddingAngle={2}
              stroke="none"
              isAnimationActive
              animationDuration={900}
            >
              {data.map((_, i) => (
                <Cell key={i} fill={palette.series[i % palette.series.length]} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip valueFormatter={(v) => `${v}%`} />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-3xl font-bold text-ink">{data.length}</span>
          <span className="text-xs uppercase tracking-wider text-muted">languages</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-2">
        {data.map((lang, i) => (
          <div key={lang.name} className="flex items-center justify-between gap-2 text-sm">
            <span className="inline-flex min-w-0 items-center gap-2 text-muted">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: palette.series[i % palette.series.length] }} />
              <span className="truncate">{lang.name}</span>
            </span>
            <span className="font-medium tabular-nums text-ink">{lang.percentage}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
