import { useQuery } from '@tanstack/react-query';
import { api, ApiClientError } from '../services/api';
import type { DeveloperProfile } from '@devpulse/shared';

/** Query hook for a single developer's profile analysis. */
export function useDeveloper(username: string) {
  return useQuery({
    queryKey: ['developer', username],
    queryFn: () => api.getDeveloper(username),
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

export type DeveloperQueryResult = ReturnType<typeof useDeveloper>;

export function isDeveloperProfile(data: unknown): data is DeveloperProfile {
  return Boolean(
    data &&
      typeof data === 'object' &&
      'username' in data &&
      'engineeringProfile' in data &&
      'recentActivity' in data,
  );
}
