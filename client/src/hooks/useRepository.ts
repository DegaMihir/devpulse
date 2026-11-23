import { useQuery } from '@tanstack/react-query';
import { api, ApiClientError } from '../services/api';
import type { RepositoryAnalysis } from '@devpulse/shared';

/** Query hook for a single repository's full analysis. */
export function useRepository(owner: string, repo: string) {
  return useQuery({
    queryKey: ['repository', owner, repo],
    queryFn: () => api.getRepository(owner, repo),
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    retry: (failureCount, error) => {
      if (error instanceof ApiClientError) {
        if (error.status >= 500) return failureCount < 2;
        return false;
      }
      return failureCount < 2;
    },
  });
}

export type RepositoryQueryResult = ReturnType<typeof useRepository>;

export function isRepositoryAnalysis(data: unknown): data is RepositoryAnalysis {
  return Boolean(data && typeof data === 'object' && 'overview' in data && 'healthScore' in data);
}
