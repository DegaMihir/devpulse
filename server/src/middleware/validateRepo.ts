import { errors } from '../utils/errors';

/**
 * GitHub validates these names itself; we mirror its rules so malformed
 * `owner/repo` input is rejected before any outbound API call is made.
 */

const OWNER_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/;
const REPO_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,99}$/;

export function assertRepoParams(owner: string, repo: string): { owner: string; repo: string } {
  if (!OWNER_RE.test(owner)) {
    throw errors.validation(
      `Invalid owner "${owner}". Owners may only contain letters, numbers and hyphens.`,
    );
  }
  if (!REPO_RE.test(repo) || repo.endsWith('.') || repo.includes('..')) {
    throw errors.validation(
      `Invalid repository name "${repo}". Names may only contain letters, numbers, ".", "_" and "-".`,
    );
  }
  return { owner, repo };
}

/**
 * GitHub username rules: letters/numbers/hyphens, max 39 chars, may not start
 * or end with a hyphen, and no consecutive hyphens.
 */
const USERNAME_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,38})$/;

export function assertUsername(username: string): string {
  if (!USERNAME_RE.test(username) || username.includes('--') || username.endsWith('-')) {
    throw errors.validation(
      `Invalid GitHub username "${username}". Usernames may only contain letters, numbers and single hyphens.`,
    );
  }
  return username;
}
