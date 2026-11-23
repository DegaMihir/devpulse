import { describe, expect, it } from 'vitest';
import { parseRepoInput } from './repoFormat';
import { healthColor } from './health';

describe('parseRepoInput', () => {
  it('accepts a valid owner/repo', () => {
    const result = parseRepoInput('facebook/react');
    expect(result).toEqual({ ok: true, owner: 'facebook', repo: 'react' });
  });

  it('trims surrounding whitespace', () => {
    const result = parseRepoInput('  vercel/next.js  ');
    expect(result).toEqual({ ok: true, owner: 'vercel', repo: 'next.js' });
  });

  it('rejects values without a slash', () => {
    expect(parseRepoInput('react').ok).toBe(false);
  });

  it('rejects invalid owners', () => {
    const result = parseRepoInput('_bad/react');
    expect(result.ok).toBe(false);
  });

  it('rejects invalid repo names', () => {
    const result = parseRepoInput('facebook/rea..ct');
    expect(result.ok).toBe(false);
  });
});

describe('healthColor', () => {
  it('returns emerald for healthy repos', () => {
    expect(healthColor(80)).toBe('#10B981');
  });

  it('returns amber for moderate repos', () => {
    expect(healthColor(60)).toBe('#F59E0B');
  });

  it('returns rose for unhealthy repos', () => {
    expect(healthColor(30)).toBe('#F43F5E');
  });
});
