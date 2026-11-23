import { formatWeekLabel } from '../../../utils/format';
import { usePalette } from '../../../hooks/usePalette';

interface TooltipEntry {
  name?: string | number;
  value?: string | number;
  color?: string;
  fill?: string;
  dataKey?: string | number;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string | number;
  labelFormatter?: (label: string | number) => string;
  valueFormatter?: (value: string | number, name?: string | number) => string;
}

/** Branded tooltip for all Recharts charts. */
export function ChartTooltip({ active, payload, label, labelFormatter, valueFormatter }: ChartTooltipProps) {
  const palette = usePalette();
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div
      className="rounded-xl border px-3.5 py-2.5 shadow-lg"
      style={{ background: palette.tooltipBg, borderColor: palette.tooltipBorder, color: palette.tooltipText }}
    >
      {label !== undefined ? (
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide opacity-70">
          {labelFormatter ? labelFormatter(label) : formatWeekLabel(String(label))}
        </p>
      ) : null}
      <div className="space-y-1">
        {payload.map((entry, i) => (
          <div key={i} className="flex items-center justify-between gap-4 text-xs">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: entry.color ?? entry.fill }} />
              <span className="opacity-80">{entry.name}</span>
            </span>
            <span className="font-semibold tabular-nums">
              {valueFormatter ? valueFormatter(entry.value ?? '', entry.name) : String(entry.value ?? '')}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
