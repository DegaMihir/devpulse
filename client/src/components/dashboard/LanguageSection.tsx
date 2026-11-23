import type { RepositoryAnalysis } from '@devpulse/shared';
import { ChartCard } from '../ui/ChartCard';
import { LanguageDonut } from './charts/LanguageDonut';

export function LanguageSection({ analysis }: { analysis: RepositoryAnalysis }) {
  const primary = analysis.languages[0];

  return (
    <ChartCard
      title="Language breakdown"
      subtitle={primary ? `Primary language: ${primary.name}` : 'No language data available'}
    >
      {analysis.languages.length > 0 ? (
        <LanguageDonut data={analysis.languages} />
      ) : (
        <p className="py-10 text-center text-sm text-muted">
          <span className="text-sm text-muted">No language data found for this repository.</span>
        </p>
      )}
    </ChartCard>
  );
}
