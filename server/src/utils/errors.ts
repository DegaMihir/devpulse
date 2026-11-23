import type { ApiErrorCode } from '@devpulse/shared';

/**
 * Error type used across the API. `status` maps to an HTTP status code and
 * `code` maps to a stable machine-readable code the frontend can branch on.
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ApiErrorCode,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const errors = {
  validation: (message: string, details?: unknown) =>
    new ApiError(400, 'VALIDATION', message, details),

  notFound: (message = 'Repository not found or is not accessible.') =>
    new ApiError(404, 'NOT_FOUND', message),

  privateRepo: (message = 'This repository appears to be private or does not exist.') =>
    new ApiError(404, 'PRIVATE', message),

  rateLimited: (resetAt?: number) =>
    new ApiError(
      429,
      'RATE_LIMITED',
      'GitHub API rate limit exceeded. Add a GITHUB_TOKEN to the server .env or try again later.',
      { resetAt },
    ),

  internal: (message = 'Something went wrong on our side.') =>
    new ApiError(500, 'INTERNAL', message),

  gatewayTimeout: (message = 'Upstream request timed out.') =>
    new ApiError(504, 'GATEWAY_TIMEOUT', message),
};
