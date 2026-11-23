import type { DeveloperProfile } from '@devpulse/shared';
import { Tag } from '../ui/Tag';

const BAR_TONES: Record<string, string> = {
  accent: 'from-accent to-accent/60',
  cyan: 'from-cyan to-cyan/60',
  emerald: 'from-emerald to-emerald/60',
  amber: 'from-amber to-amber/60',
  rose: 'from-rose to-rose/60',
};

const TONE_ORDER = ['accent', 'cyan', 'emerald', 'amber', 'rose'] as const;

export function EngineeringProfileSection({ profile }: { profile: DeveloperProfile }) {
  const areas = profile.engineeringProfile;
  if (areas.length === 0) {
    return (
      <div className="card animate-fade-up p-6 text-sm leading-relaxed text-muted">
        Not enough public, language-tagged repositories to infer an engineering profile.
      </div>
    );
  }

  return (
    <div className="card animate-fade-up p-6">
      <div className="space-y-5">
        {areas.map((area, i) => (
          <div key={area.name}>
            <div className="flex items-baseline justify-between gap-4">
              <span className="font-display text-base font-semibold text-ink">{area.name}</span>
              <span className="text-sm font-medium tabular-nums text-muted">{area.percentage}%</span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface-2">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${BAR_TONES[TONE_ORDER[i % TONE_ORDER.length]]}`}
                style={{ width: `${Math.max(area.percentage, 2)}%` }}
              />
            </div>
            {area.signals.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {area.signals.map((signal) => (
                  <Tag key={signal} label={signal} />
                ))}
              </div>
            ) : null}
          </div>
        ))}
      </div>
      <p className="mt-6 border-t border-line pt-4 text-xs leading-relaxed text-muted">
        Heuristic estimate based on the languages and topics of public repositories. Treat it as a signal,
        not a verified skill assessment.
      </p>
    </div>
  );
}
