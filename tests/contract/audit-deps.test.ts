import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

/**
 * The audit asks a remote registry. When the registry fails, `npm audit --json`
 * prints an error object with no `vulnerabilities` key, and this gate used to
 * read that as "0 advisories" — on PR #108 it went red only because the one
 * remaining exemption then looked stale; with none left it would have passed
 * having audited nothing (SPEC-0002 R10, CON-VER-005, CON-VER-009).
 */
const ROOT = resolve(__dirname, '../..');

/** The script reads its allowlist from the working directory, so each run gets its
 *  own: these tests must not change meaning when the real list does. */
function runWithFakeNpm(output: string, code: number, allowed: object[] = []) {
  const dir = mkdtempSync(join(tmpdir(), 'fake-npm-'));
  const npm = join(dir, 'npm');
  writeFileSync(npm, `#!/bin/sh\ncat <<'JSON'\n${output}\nJSON\nexit ${code}\n`);
  chmodSync(npm, 0o755);
  mkdirSync(join(dir, 'security'));
  writeFileSync(join(dir, 'security/audit-allowlist.json'), JSON.stringify({ allowed }));
  return spawnSync(process.execPath, [join(ROOT, 'scripts/audit-deps.mjs')], {
    cwd: dir,
    encoding: 'utf8',
    env: { ...process.env, PATH: `${dir}:${process.env.PATH}` },
  });
}

describe('audit-deps when the registry cannot answer', () => {
  it('fails as "could not audit", not as zero advisories', () => {
    const r = runWithFakeNpm(
      JSON.stringify({ error: { code: 'ENOAUDIT', summary: 'audit endpoint returned an error' } }),
      1,
    );
    expect(r.status).toBe(2);
    expect(r.stdout + r.stderr).toMatch(/could not audit/i);
    expect(r.stdout + r.stderr).toMatch(/audit endpoint returned an error/);
    expect(r.stdout).not.toMatch(/0 advisories/);
    expect(r.stdout).not.toMatch(/stale exemptions/);
  });

  const EMPTY = JSON.stringify({
    vulnerabilities: {},
    metadata: { vulnerabilities: { total: 0 }, dependencies: { total: 500 } },
  });

  it('still reads a real answer with nothing in it as clean', () => {
    const r = runWithFakeNpm(EMPTY, 0);
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/0 advisories/);
  });

  it('fails an exemption whose advisory is gone, as a finding and not as "could not audit"', () => {
    const r = runWithFakeNpm(EMPTY, 0, [
      { advisory: 'postcss', tree: 'production', reason: 'test', reviewed: '2026-12-22' },
    ]);
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/stale exemptions[\s\S]*production:postcss/);
  });
});
