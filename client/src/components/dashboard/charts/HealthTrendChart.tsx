import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { HealthHistoryPoint } from '@devpulse/shared';
import { usePalette } from '../../../hooks/usePalette';
import { ChartTooltip } from './ChartTooltip';

const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en', { month: 'short', day: 'numeric' });
const longDate = (iso: string) =>
  new Date(iso).toLocaleString('en', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });

export function HealthTrendChart({ data }: { data: HealthHistoryPoint[] }) {
  const palette = usePalette();

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
          <CartesianGrid stroke={palette.grid} strokeDasharray="4 4" vertical={false} />
          <XAxis
            dataKey="takenAt"
            tickFormatter={shortDate}
            tick={{ fill: palette.muted, fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: palette.grid }}
            minTickGap={32}
          />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 25, 50, 75, 100]}
            tick={{ fill: palette.muted, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            width={40}
          />
          <Tooltip
            cursor={{ stroke: palette.cursor }}
            content={
              <ChartTooltip
                labelFormatter={(label) => longDate(String(label))}
                valueFormatter={(value) => `${value}/100`}
              />
            }
          />
          <Line
            type="monotone"
            dataKey="score"
            name="Health score"
            stroke={palette.series[0]}
            strokeWidth={2.5}
            dot={{ r: 3.5, strokeWidth: 0, fill: palette.series[0] }}
            activeDot={{ r: 5.5 }}
            isAnimationActive
            animationDuration={1100}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
