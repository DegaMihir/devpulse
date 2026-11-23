import { useState } from 'react';
import { FileDown, Loader2 } from 'lucide-react';
import { downloadPdfReport } from '../../services/api';

interface ExportButtonProps {
  owner: string;
  repo: string;
}

export function ExportButton({ owner, repo }: ExportButtonProps) {
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');

  const handleClick = async () => {
    setState('loading');
    try {
      await downloadPdfReport(owner, repo);
      setState('done');
      setTimeout(() => setState('idle'), 2500);
    } catch {
      setState('error');
      setTimeout(() => setState('idle'), 2500);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={state === 'loading'}
      className="inline-flex items-center gap-2 rounded-xl border border-accent/30 bg-accent-soft px-4 py-2.5 text-sm font-semibold text-accent transition-all duration-300 hover:border-accent hover:bg-accent hover:text-white disabled:cursor-wait disabled:opacity-60"
    >
      {state === 'loading' ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <FileDown className="h-4 w-4" />
      )}
      {state === 'done' ? 'PDF downloaded' : state === 'error' ? 'Export failed' : 'Export PDF report'}
    </button>
  );
}
