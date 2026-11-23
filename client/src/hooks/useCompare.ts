import { useQuery } from '@tanstack/react-query';
import { api, ApiClientError, type RepoRef } from '../services/api';
import type { CompareResponse } from '@devpulse/shared';

/** Query hook that loads two repos' analyses side-by-side. */
export function useCompare(a: RepoRef, b: RepoRef) {
  return useQuery({
    queryKey: ['compare', a.owner, a.repo, b.owner, b.repo],
    queryFn: () => api.compareRepositories(a, b),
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

export type CompareQueryResult = ReturnType<typeof useCompare>;

export function isCompareResponse(data: unknown): data is CompareResponse {
  return Boolean(data && typeof data === 'object' && 'repoA' in data && 'repoB' in data);
}
