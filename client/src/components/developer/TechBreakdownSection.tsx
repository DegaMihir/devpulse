import type { DeveloperProfile, TechShare } from '@devpulse/shared';
import { usePalette } from '../../hooks/usePalette';

function TechList({ items, empty }: { items: TechShare[]; empty: string }) {
  const palette = usePalette();
  if (items.length === 0) {
    return <p className="text-sm leading-relaxed text-muted">{empty}</p>;
  }
  return (
    <div className="space-y-4">
      {items.map((item, i) => (
        <div key={item.name}>
          <div className="flex items-baseline justify-between gap-4">
            <span className="inline-flex min-w-0 items-center gap-2 text-sm text-ink">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: palette.series[i % palette.series.length] }} />
              <span className="truncate font-medium">{item.name}</span>
            </span>
            <span className="text-xs tabular-nums text-muted">
              {item.percentage}% · {item.count} {item.count === 1 ? 'repo' : 'repos'}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full rounded-full"
              style={{ width: `${Math.max(item.percentage, 2)}%`, background: palette.series[i % palette.series.length] }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TechBreakdownSection({ profile }: { profile: DeveloperProfile }) {
  return (
    <div className="grid animate-fade-up gap-5 lg:grid-cols-2">
      <div className="card p-6">
        <h3 className="font-display text-lg font-semibold text-ink">Languages</h3>
        <div className="mt-5">
          <TechList items={profile.languages} empty="No language-tagged public repositories." />
        </div>
      </div>
      <div className="card p-6">
        <h3 className="font-display text-lg font-semibold text-ink">Frameworks &amp; tooling</h3>
        <div className="mt-5">
          <TechList items={profile.frameworks} empty="No recognizable framework topics found." />
        </div>
      </div>
    </div>
  );
}
