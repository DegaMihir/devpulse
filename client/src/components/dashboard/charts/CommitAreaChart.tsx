import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { WeeklyCommitPoint } from '@devpulse/shared';
import { usePalette } from '../../../hooks/usePalette';
import { ChartTooltip } from './ChartTooltip';

interface CommitAreaChartProps {
  data: WeeklyCommitPoint[];
  mode?: 'commits' | 'lines';
}

export function CommitAreaChart({ data, mode = 'commits' }: CommitAreaChartProps) {
  const palette = usePalette();

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
          <defs>
            <linearGradient id="commitFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={palette.series[0]} stopOpacity={0.5} />
              <stop offset="100%" stopColor={palette.series[0]} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={palette.grid} strokeDasharray="4 4" vertical={false} />
          <XAxis
            dataKey="weekStart"
            tickFormatter={(iso: string) => new Date(iso).toLocaleDateString('en', { month: 'short' })}
            tick={{ fill: palette.muted, fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: palette.grid }}
            minTickGap={32}
          />
          <YAxis
            tick={{ fill: palette.muted, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            width={40}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ stroke: palette.cursor }} />
          {mode === 'commits' ? (
            <Area
              type="monotone"
              dataKey="commits"
              name="Commits"
              stroke={palette.series[0]}
              strokeWidth={2}
              fill="url(#commitFill)"
              isAnimationActive
              animationDuration={1100}
            />
          ) : (
            <>
              <Area type="monotone" dataKey="additions" name="Additions" stackId="1" stroke={palette.series[2]} fill={palette.series[2]} fillOpacity={0.55} strokeWidth={1.5} animationDuration={1100} />
              <Area type="monotone" dataKey="deletions" name="Deletions" stackId="1" stroke={palette.series[4]} fill={palette.series[4]} fillOpacity={0.4} strokeWidth={1.5} animationDuration={1100} />
            </>
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
