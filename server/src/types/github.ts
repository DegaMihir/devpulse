/** Minimal GitHub REST API response shapes used by the aggregation service. */

export interface GhUser {
  login: string;
  name: string | null;
  avatar_url: string;
  bio: string | null;
  company: string | null;
  location: string | null;
  blog: string | null;
  twitter_username: string | null;
  html_url: string;
  created_at: string;
  followers: number;
  following: number;
  public_repos: number;
}

export interface GhRepo {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  homepage: string | null;
  default_branch: string;
  language: string | null;
  topics?: string[];
  size: number;
  is_archived: boolean;
  is_fork: boolean;
  is_template: boolean;
  private: boolean;
  has_issues: boolean;
  has_wiki: boolean;
  created_at: string;
  updated_at: string;
  pushed_at: string;
  stargazers_count: number;
  forks_count: number;
  watchers_count: number;
  open_issues_count: number;
  owner: { login: string; avatar_url: string; type: string };
  license: { key: string; name: string; spdx_id: string | null; url: string | null } | null;
}

export interface GhReadme {
  size?: number;
  name?: string;
}

export interface GhContributorStats {
  author: { login: string; avatar_url: string };
  total: number;
  weeks: Array<{ w: number; a: number; d: number; c: number }>;
}

export interface GhContributor {
  login: string;
  avatar_url: string;
  contributions: number;
}

export interface GhIssue {
  number: number;
  state: string;
  created_at: string;
  closed_at: string | null;
  pull_request?: unknown;
}

export interface GhPull {
  number: number;
  state: string;
  created_at: string;
  closed_at: string | null;
  merged_at: string | null;
}

export interface GhRelease {
  tag_name: string;
  name: string | null;
  published_at: string | null;
  html_url: string;
  prerelease: boolean;
  draft: boolean;
  author: { login: string } | null;
  body: string | null;
}
