import { useMemo, useState } from 'react';
import type { DeveloperProfile } from '@devpulse/shared';
import { usePalette } from '../../hooks/usePalette';
import {
  COMMON_TIME_ZONES,
  DAY_LABELS,
  MIN_COMMITS_FOR_LABELS,
  browserTimeZone,
  buildActivityGrid,
  formatHour,
  summarizeActivity,
} from '../../utils/activityTime';
import { ChartCard } from '../ui/ChartCard';

const HOUR_TICKS = [0, 3, 6, 9, 12, 15, 18, 21];

function intensity(count: number, max: number): number {
  if (count === 0 || max === 0) return 0.07;
  return 0.25 + 0.75 * (count / max);
}

export function CodingHoursSection({ profile }: { profile: DeveloperProfile }) {
  const palette = usePalette();
  const ownZone = useMemo(browserTimeZone, []);
  const [timeZone, setTimeZone] = useState(ownZone);

  const zones = useMemo(() => [ownZone, ...COMMON_TIME_ZONES.filter((z) => z !== ownZone)], [ownZone]);
  const grid = useMemo(() => buildActivityGrid(profile.commitTimestamps ?? [], timeZone), [profile.commitTimestamps, timeZone]);
  const summary = useMemo(() => summarizeActivity(grid), [grid]);

  const zoneName = timeZone === ownZone ? `${timeZone} (your time zone)` : timeZone;

  const picker = (
    <label className="flex items-center gap-2 text-xs text-muted">
      <span>Time zone</span>
      <select
        value={timeZone}
        onChange={(e) => setTimeZone(e.target.value)}
        className="rounded-lg border border-line bg-surface-2 px-2.5 py-1.5 text-xs font-medium text-ink outline-none focus:border-accent"
        aria-label="Time zone for the coding-hours grid"
      >
        {zones.map((zone) => (
          <option key={zone} value={zone}>
            {zone === ownZone ? `${zone} (yours)` : zone}
          </option>
        ))}
      </select>
    </label>
  );

  if (grid.total === 0) {
    return (
      <ChartCard title="Coding hours" subtitle="When this developer commits, by day and hour.">
        <p className="py-10 text-center text-sm text-muted">
          No recent public commits were found for @{profile.username}, or GitHub search was unavailable. Try again in a minute.
        </p>
      </ChartCard>
    );
  }

  return (
    <ChartCard
      title="Coding hours"
      subtitle={`Based on their latest ${grid.total} public commits · times shown in ${zoneName}`}
      right={picker}
    >
      {summary.labels.length > 0 ? (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {summary.labels.map((label) => (
            <span key={label} className="rounded-full border border-line bg-surface-2 px-3 py-1 text-xs font-semibold text-ink">
              {label}
            </span>
          ))}
          {summary.peakDay !== null && summary.peakHour !== null ? (
            <span className="text-xs text-muted">
              Busiest: {DAY_LABELS[summary.peakDay]} around {formatHour(summary.peakHour)}
            </span>
          ) : null}
        </div>
      ) : (
        <p className="mb-4 text-xs text-muted">
          Only {grid.total} commits found, so there are too few to call it a pattern (we label habits from {MIN_COMMITS_FOR_LABELS}+).
        </p>
      )}

      <div className="overflow-x-auto pb-1">
        <div className="min-w-[560px]">
          <div className="grid gap-[3px]" style={{ gridTemplateColumns: 'auto repeat(24, minmax(0, 1fr))' }}>
            {DAY_LABELS.map((day, d) => (
              <Row key={day} label={day} counts={grid.counts[d]} max={grid.max} color={palette.series[0]} dayLabel={day} />
            ))}
            <span />
            {Array.from({ length: 24 }, (_, hour) => (
              <span key={hour} className="text-center text-[10px] text-muted">
                {HOUR_TICKS.includes(hour) ? formatHour(hour).replace(' ', '') : ''}
              </span>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] text-muted">
            <span>Fewer commits</span>
            {[0.1, 0.35, 0.6, 0.85, 1].map((level) => (
              <span key={level} className="h-3 w-3 rounded-[3px]" style={{ background: palette.series[0], opacity: level }} />
            ))}
            <span>More</span>
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-muted">
        GitHub reports commit times in UTC, so the developer&apos;s own time zone isn&apos;t known. Change the time zone above to see
        their hours in a different place. This reflects recent public commits only, not all their work.
      </p>
    </ChartCard>
  );
}

function Row({
  label,
  counts,
  max,
  color,
  dayLabel,
}: {
  label: string;
  counts: number[];
  max: number;
  color: string;
  dayLabel: string;
}) {
  return (
    <>
      <span className="pr-1 text-[11px] leading-6 text-muted">{label}</span>
      {counts.map((count, hour) => (
        <div
          key={hour}
          title={`${dayLabel} ${formatHour(hour)}: ${count} commit${count === 1 ? '' : 's'}`}
          className="h-6 rounded-[4px] transition-transform hover:scale-110"
          style={{ background: color, opacity: intensity(count, max) }}
        />
      ))}
    </>
  );
}
