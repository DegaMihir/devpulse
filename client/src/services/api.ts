import type { ApiErrorBody, CompareResponse, DeveloperProfile, HealthHistory, RepositoryAnalysis } from '@devpulse/shared';

/**
 * Centralized API client — the only place in the frontend that talks to the
 * backend. Components and hooks never call `fetch` directly.
 */

export type ApiErrorCode = NonNullable<ApiErrorBody['error']>['code'];

export class ApiClientError extends Error {
  constructor(
    readonly status: number,
    readonly code: ApiErrorCode | 'NETWORK',
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

async function request<T>(path: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, { headers: { Accept: 'application/json' } });
  } catch {
    throw new ApiClientError(0, 'NETWORK', 'Could not reach the DevPulse API. Is the server running?');
  }

  if (!res.ok) {
    let body: ApiErrorBody | null = null;
    try {
      body = (await res.json()) as ApiErrorBody;
    } catch {
      /* non-JSON error body */
    }
    const error = body?.error;
    throw new ApiClientError(res.status, error?.code ?? 'INTERNAL', error?.message ?? `Request failed (${res.status})`, error?.details);
  }
  return (await res.json()) as T;
}

export interface RepoRef {
  owner: string;
  repo: string;
}

export const api = {
  getRepository(owner: string, repo: string): Promise<RepositoryAnalysis> {
    return request<RepositoryAnalysis>(`/api/repository/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`);
  },

  getHistory(owner: string, repo: string): Promise<HealthHistory> {
    return request<HealthHistory>(`/api/repository/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/history`);
  },

  getDeveloper(username: string): Promise<DeveloperProfile> {
    return request<DeveloperProfile>(`/api/developer/${encodeURIComponent(username)}`);
  },

  compareRepositories(a: RepoRef, b: RepoRef): Promise<CompareResponse> {
    return request<CompareResponse>(
      `/api/repository/${encodeURIComponent(a.owner)}/${encodeURIComponent(a.repo)}/compare/${encodeURIComponent(b.owner)}/${encodeURIComponent(b.repo)}`,
    );
  },

  exportUrl(owner: string, repo: string): string {
    return `/api/repository/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/export`;
  },
};

/** Download the PDF report for a repo. */
export async function downloadPdfReport(owner: string, repo: string): Promise<void> {
  const res = await fetch(api.exportUrl(owner, repo));
  if (!res.ok) {
    throw new ApiClientError(res.status, 'INTERNAL', 'Could not generate the PDF report.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `devpulse-${owner}-${repo}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
