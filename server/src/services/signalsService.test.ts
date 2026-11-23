import { describe, expect, it } from 'vitest';
import type { ContributorActivity } from '@devpulse/shared';
import {
  busFactorSignal,
  ciSignal,
  computeBusFactor,
  dependencyUpdatesSignal,
  licenseSignal,
  securityPolicySignal,
  type DirEntry,
  type WorkflowRun,
} from './signalsService';

const person = (login: string, totalCommits: number): ContributorActivity => ({
  login,
  avatarUrl: '',
  totalCommits,
  lastContributionAt: null,
  activeLast90Days: true,
  weeks: [],
});

const run = (conclusion: string | null): WorkflowRun => ({
  conclusion,
  created_at: '2026-01-01T00:00:00Z',
  html_url: 'https://github.com/o/r/actions/runs/1',
});

const file = (name: string): DirEntry => ({ name, type: 'file', html_url: `https://github.com/o/r/blob/main/${name}` });
const dir = (name: string): DirEntry => ({ name, type: 'dir' });

describe('bus factor', () => {
  it('counts the fewest people covering half of the commits', () => {
    expect(computeBusFactor([person('a', 50), person('b', 30), person('c', 20)])?.busFactor).toBe(1);
    expect(computeBusFactor([person('a', 40), person('b', 35), person('c', 25)])?.busFactor).toBe(2);
    expect(computeBusFactor([person('a', 20), person('b', 20), person('c', 20), person('d', 20), person('e', 20)])?.busFactor).toBe(3);
  });

  it('is null with no commits', () => {
    expect(computeBusFactor([])).toBeNull();
    expect(computeBusFactor([person('a', 0)])).toBeNull();
  });

  it('rates 1 person as a risk, 2 as watch, 3+ as good', () => {
    expect(busFactorSignal([person('solo', 100)], true).status).toBe('bad');
    expect(busFactorSignal([person('a', 40), person('b', 35), person('c', 25)], true).status).toBe('warn');
    // Four equal contributors: two of them already cover half, so that is 2 (watch), not 3.
    expect(busFactorSignal([person('a', 25), person('b', 25), person('c', 25), person('d', 25)], true).status).toBe('warn');
    expect(
      busFactorSignal([person('a', 20), person('b', 20), person('c', 20), person('d', 20), person('e', 20)], true).status,
    ).toBe('good');
  });

  it('says so when only the capped contributor list was available', () => {
    expect(busFactorSignal([person('a', 10), person('b', 10), person('c', 10)], false).detail).toContain('top contributors only');
    expect(busFactorSignal([], true).status).toBe('unknown');
  });
});

describe('license', () => {
  it('flags a missing license as a risk', () => {
    expect(licenseSignal(null).status).toBe('bad');
  });
  it('flags a custom license as watch', () => {
    expect(licenseSignal({ key: 'other', name: 'Other', spdxId: 'NOASSERTION', url: null }).status).toBe('warn');
  });
  it('accepts a recognised license', () => {
    const signal = licenseSignal({ key: 'mit', name: 'MIT License', spdxId: 'MIT', url: 'https://x' });
    expect(signal).toMatchObject({ status: 'good', value: 'MIT', url: 'https://x' });
  });
});

describe('CI status', () => {
  it('is unknown with no runs, and ignores cancelled or skipped ones', () => {
    expect(ciSignal(null).status).toBe('unknown');
    expect(ciSignal([]).status).toBe('unknown');
    expect(ciSignal([run('cancelled'), run('skipped')]).status).toBe('unknown');
  });
  it('is good when the latest run and most runs pass', () => {
    const signal = ciSignal([run('success'), run('success'), run('success'), run('success'), run('failure')]);
    expect(signal).toMatchObject({ status: 'good', value: 'Passing' });
  });
  it('is watch when the latest passes but many runs failed', () => {
    expect(ciSignal([run('success'), run('failure'), run('failure')]).status).toBe('warn');
  });
  it('is a risk when the latest fails and most runs fail', () => {
    expect(ciSignal([run('failure'), run('failure'), run('success')])).toMatchObject({ status: 'bad', value: 'Failing' });
  });
});

describe('security policy', () => {
  it('finds SECURITY.md in the root or .github, any case', () => {
    expect(securityPolicySignal([file('SECURITY.md')], null, 'https://github.com/o/r', 'main').status).toBe('good');
    expect(securityPolicySignal([dir('.github')], [file('security.md')], 'https://github.com/o/r', 'main').status).toBe('good');
  });
  it('says not found when the files are readable but there is no policy', () => {
    expect(securityPolicySignal([file('README.md')], null, 'https://github.com/o/r', 'main')).toMatchObject({
      status: 'warn',
      value: 'Not found',
    });
  });
  it('is unknown when nothing could be read', () => {
    expect(securityPolicySignal(null, null, 'https://github.com/o/r', 'main').status).toBe('unknown');
  });
});

describe('dependency updates', () => {
  it('detects Dependabot in .github', () => {
    expect(dependencyUpdatesSignal([dir('.github')], [file('dependabot.yml')])).toMatchObject({ status: 'good', value: 'Dependabot' });
  });
  it('detects Renovate at the root', () => {
    expect(dependencyUpdatesSignal([file('renovate.json')], null)).toMatchObject({ status: 'good', value: 'Renovate' });
  });
  it('says not set up when there is no .github folder and no config', () => {
    expect(dependencyUpdatesSignal([file('README.md')], null)).toMatchObject({ status: 'warn', value: 'Not set up' });
  });
  it('is unknown when .github exists but could not be read', () => {
    expect(dependencyUpdatesSignal([dir('.github')], null).status).toBe('unknown');
    expect(dependencyUpdatesSignal(null, null).status).toBe('unknown');
  });
});
