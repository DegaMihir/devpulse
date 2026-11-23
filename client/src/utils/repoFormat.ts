/** Parsing/validation for `owner/repo` input, mirroring the backend's rules. */

export const OWNER_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/;
export const REPO_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,99}$/;

export type RepoParseResult =
  | { ok: true; owner: string; repo: string }
  | { ok: false; error: string };

export function parseRepoInput(input: string): RepoParseResult {
  const trimmed = input.trim();
  const parts = trimmed.split('/');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { ok: false, error: 'Use the "owner/repo" format, e.g. react/react' };
  }
  const [owner, repo] = parts;
  if (!OWNER_RE.test(owner)) {
    return { ok: false, error: 'Invalid owner. Owners use letters, numbers and hyphens.' };
  }
  if (!REPO_RE.test(repo) || repo.endsWith('.') || repo.includes('..')) {
    return { ok: false, error: 'Invalid repository name.' };
  }
  return { ok: true, owner, repo };
}

/** GitHub username rules, mirroring the backend (letters, numbers, single hyphens). */
export const USERNAME_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/;

export type UsernameParseResult =
  | { ok: true; username: string }
  | { ok: false; error: string };

export function parseUsernameInput(input: string): UsernameParseResult {
  const username = input.trim();
  if (!username) {
    return { ok: false, error: 'Enter a GitHub username.' };
  }
  if (!USERNAME_RE.test(username) || username.includes('--') || username.endsWith('-')) {
    return { ok: false, error: 'Invalid username. Use letters, numbers and single hyphens.' };
  }
  return { ok: true, username };
}
