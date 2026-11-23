import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';

/**
 * Saved health snapshots for a repo. `analyzedAt` is part of the key so the
 * history refetches after a fresh analysis (which may have saved a new point).
 */
export function useHealthHistory(owner: string, repo: string, analyzedAt: string) {
  return useQuery({
    queryKey: ['history', owner, repo, analyzedAt],
    queryFn: () => api.getHistory(owner, repo),
    staleTime: 60_000,
    retry: 1,
  });
}
