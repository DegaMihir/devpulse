import { Inbox } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { IssueStats } from '@devpulse/shared';
import { usePalette } from '../../../hooks/usePalette';
import { ChartTooltip } from './ChartTooltip';

export function IssueTrendChart({ data }: { data: IssueStats['recentTrend'] }) {
  const palette = usePalette();
  const hasData = data.some((t) => t.opened > 0 || t.closed > 0);

  return (
    <div className="relative h-52 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
          <CartesianGrid stroke={palette.grid} strokeDasharray="4 4" vertical={false} />
          <XAxis
            dataKey="weekStart"
            tickFormatter={(iso: string) => new Date(iso).toLocaleDateString('en', { month: 'short' })}
            tick={{ fill: palette.muted, fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: palette.grid }}
            minTickGap={28}
          />
          <YAxis
            tick={{ fill: palette.muted, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            width={36}
            domain={hasData ? undefined : [0, 4]}
            ticks={hasData ? undefined : [0, 1, 2, 3, 4]}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ stroke: palette.cursor }} />
          {hasData && (
            <>
              <Area type="monotone" dataKey="opened" name="Opened" stroke={palette.series[4]} fill="transparent" strokeWidth={2} animationDuration={900} />
              <Area type="monotone" dataKey="closed" name="Closed" stroke={palette.series[2]} fill="transparent" strokeWidth={2} animationDuration={900} />
            </>
          )}
        </AreaChart>
      </ResponsiveContainer>
      {hasData ? null : (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 text-center">
          <Inbox className="h-7 w-7 text-muted" />
          <p className="text-sm font-medium text-muted">No data available</p>
        </div>
      )}
    </div>
  );
}
