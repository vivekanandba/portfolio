import { describe, it, expect, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { satisfies, subset } from 'semver';

/**
 * The delivery path is code too, and none of it is covered by the application
 * suites (CON-COV-001). These assert the security properties of the workflows
 * themselves, because a moving tag or a deleted scanning step is exactly the
 * kind of change that looks like tidying in a diff.
 */
const ROOT = resolve(__dirname, '../..');
const DIR = join(ROOT, '.github/workflows');
const workflows = readdirSync(DIR)
  .filter((f) => /\.ya?ml$/.test(f))
  .map((f) => [f, readFileSync(join(DIR, f), 'utf8')] as const);

/**
 * setup-node with `check-latest: true` installs the newest release of the major
 * it is given, which a test cannot know. `${major}.999.999` stands for it: any
 * floor in the major passes and a ceiling inside it fails (the safe side). A
 * floor above the newest real release would pass, so where the local Node has
 * the same major it is checked too, as a real release. `local` is an argument
 * so both sides of that can be tested.
 */
export function nodeMajorAccepts(
  major: number,
  range: string,
  local: string = process.versions.node,
): boolean {
  if (Number(local.split('.')[0]) === major && !satisfies(local, range)) return false;
  return satisfies(`${major}.999.999`, range);
}

/**
 * Whether every Node a promised range admits is one the package accepts: the
 * whole range, so raising its floor moves the check with it and an open top
 * (`>=26`) meets a package's ceiling (`<27`). Sampling versions missed one
 * side or the other (follow-ups from #127, and round 1 of #130).
 */
export function promisesOnlyAccepted(promised: string, accepted: string): boolean {
  return subset(promised, accepted);
}

/** npm's `os`: a list of allowed platforms, or of `!`-negated ones to refuse. */
export function installsOnLinux(os?: string[]): boolean {
  if (!os || os.length === 0 || (os.length === 1 && os[0] === 'any')) return true;
  if (os.includes('!linux')) return false;
  return os.includes('linux') || os.every((o) => o.startsWith('!'));
}

describe('the workflows', () => {
  it('there are some, and they are read', () => {
    expect(workflows.length).toBeGreaterThan(0);
  });

  it.each(workflows.map(([name]) => name))(
    '%s pins every action to a commit SHA, not a moving tag',
    (name) => {
      const text = workflows.find(([f]) => f === name)![1];
      const uses = [...text.matchAll(/uses:\s*(\S+)/g)].map((m) => m[1]);
      const unpinned = uses.filter((ref) => !/@[0-9a-f]{40}$/.test(ref));
      // A tag can be moved to point at different code after review. A SHA cannot.
      expect(unpinned, `${name} uses actions by tag`).toEqual([]);
    },
  );

  it.each(workflows.map(([name]) => name))(
    '%s keeps a readable version comment beside each pinned SHA',
    (name) => {
      const text = workflows.find(([f]) => f === name)![1];
      const pins = [...text.matchAll(/uses:\s*\S+@[0-9a-f]{40}(.*)$/gm)].map((m) => m[1]);
      // Forty hex characters tell a reader nothing about what version they are on.
      for (const trailing of pins) expect(trailing.trim(), name).toMatch(/^#\s*v?\d/);
    },
  );

  const ci = workflows.find(([f]) => f === 'ci.yml')![1];
  const scripts = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts as Record<
    string,
    string
  >;

  it('runs each test suite as its own named step, so a red check names the suite', () => {
    for (const suite of [
      'contract',
      'unit',
      'accessibility',
      'security',
      'secrets',
      'visual',
      'e2e',
    ]) {
      expect(ci, `no step for the ${suite} suite`).toMatch(new RegExp(`Suite — ${suite}`, 'i'));
    }
  });

  it('scans the full history for secrets, not just the working tree', () => {
    // `fetch-depth: 0` is the whole point: the 2026-07-23 export leak was in
    // history, where a shallow clone would never have seen it.
    expect(ci).toContain('gitleaks detect');
    const secretsJob = ci.split('\n  secrets:')[1]?.split('\n  e2e:')[0] ?? '';
    expect(secretsJob, 'the secrets job must clone full history').toContain('fetch-depth: 0');
  });

  it('audits dependencies and enforces the coverage floors', () => {
    expect(ci).toContain('npm run test:security');
    expect(ci).toContain('npm run test:coverage');
    expect(ci).toContain('npm run check:size');
  });

  it('keeps the pixel baselines out of the bare-runner e2e job', () => {
    // A bare `playwright test` runs every project, the visual one included, on
    // ubuntu-latest — whose fonts are not the container's. Those baselines can
    // only fail there, and for weeks they did not, because a 1% tolerance was
    // absorbing runner-versus-container drift along with everything else (#74).
    const e2eJob = ci.split('\n  e2e:')[1] ?? '';
    expect(e2eJob, 'an e2e job').toBeTruthy();
    expect(e2eJob).toContain('npm run test:e2e');
    expect(e2eJob).not.toMatch(/run:\s*npx playwright test\s*$/m);
    // And the script it calls must actually select the behavioural projects.
    expect(scripts['test:e2e']).toMatch(/--project=desktop/);
    expect(scripts['test:e2e']).toMatch(/--project=mobile/);
    expect(scripts['test:e2e']).not.toMatch(/--project=visual/);
  });

  it('runs the pixel baselines in the container they were made in', () => {
    // Text renders differently between machines. Baselines generated in the
    // Playwright container and compared on a bare runner fail for font reasons
    // that have nothing to do with the change (SPEC-0003).
    const visualJob = ci.split('\n  visual:')[1]?.split('\n  e2e:')[0] ?? '';
    expect(visualJob, 'a visual job').toBeTruthy();
    expect(visualJob).toContain('mcr.microsoft.com/playwright:');
    expect(visualJob).toContain('npm run test:visual');
    // And the diff image is uploaded, because a percentage explains nothing.
    expect(visualJob).toContain('upload-artifact');
  });

  const deploy = workflows.find(([f]) => f === 'deploy.yml')![1];

  it('verifies the deployed site is the commit that was just built', () => {
    // A green deploy means the artifact was published, not that this artifact
    // is live or that the site works (CON-VER-003, CON-COV-001).
    expect(deploy).toContain('scripts/verify-live.mjs');
    expect(deploy).toContain('--commit');
    expect(deploy).toContain('github.sha');
  });
});

/**
 * Structure, not just text (SPEC-0003 R10). A workflow that is valid YAML can
 * still be one Actions refuses to start: #87 inserted a `run:` step between
 * `actions/checkout` and that step's own `with:` block, so `with:` hung off a
 * run step and every run for a week ended with no jobs and "log not found" —
 * on main, on every branch, on dependabot's. Nothing here parsed the files.
 */
type Step = { uses?: string; run?: string; with?: Record<string, unknown>; name?: string };
type Job = {
  steps?: Step[];
  'timeout-minutes'?: number;
  container?: string | { image?: string; options?: string };
};
type Workflow = { jobs: Record<string, Job> };

describe('the workflows are ones Actions will start', () => {
  const parsed = workflows.map(([name, text]) => [name, parseYaml(text) as Workflow] as const);

  it.each(parsed.map(([name]) => name))('%s: every step is exactly one of uses or run', (name) => {
    const wf = parsed.find(([n]) => n === name)![1];
    for (const [job, def] of Object.entries(wf.jobs)) {
      for (const [i, step] of (def.steps ?? []).entries()) {
        const kinds = ['uses', 'run'].filter((k) => k in step);
        expect(
          kinds,
          `${name} › ${job} › step ${i + 1} (${step.name ?? step.uses ?? 'run'})`,
        ).toHaveLength(1);
      }
    }
  });

  it.each(parsed.map(([name]) => name))('%s: a with block belongs to a uses step', (name) => {
    const wf = parsed.find(([n]) => n === name)![1];
    for (const [job, def] of Object.entries(wf.jobs)) {
      for (const [i, step] of (def.steps ?? []).entries()) {
        if ('with' in step) {
          expect(
            step.uses,
            `${name} › ${job} › step ${i + 1} has with: but no uses:`,
          ).toBeDefined();
        }
      }
    }
  });

  it.each(parsed.map(([name]) => name))('%s: every job declares timeout-minutes', (name) => {
    // A hung job runs until the platform kills it at six hours; the fleet's
    // September 2026 bill was 2,197 of 2,000 free minutes (SPEC-0003 R11).
    const wf = parsed.find(([n]) => n === name)![1];
    for (const [job, def] of Object.entries(wf.jobs)) {
      expect(def['timeout-minutes'], `${name} › ${job} has no timeout-minutes`).toBeTypeOf(
        'number',
      );
    }
  });

  it.each(parsed.map(([name]) => name))('%s: a container job runs as the host user', (name) => {
    // A root container left root-owned files on the self-hosted runner that
    // broke every later job on it (fleet, 2026-09-26). house-gates refuses a
    // container without --user; this is the same check where CI can see it.
    const wf = parsed.find(([n]) => n === name)![1];
    for (const [job, def] of Object.entries(wf.jobs)) {
      if (def.container === undefined) continue;
      const options = typeof def.container === 'string' ? '' : (def.container.options ?? '');
      expect(options, `${name} › ${job} container has no --user`).toMatch(/--user\s+1001:1001/);
    }
  });

  it('runs every browser job in the Playwright container pinned to the lockfile version', () => {
    // ubuntu-latest moved to Ubuntu 26.04 on 2026-11-07 and Playwright 1.51.1
    // cannot install Chromium there; the pinned container is immune to the
    // runner image moving under it (SPEC-0003 R12). The tag must be the
    // lockfile's version, not package.json's range: ^1.54 resolved to 1.62 and
    // 1.61 in two fleet repos (CON-COV-003, both sides of the boundary).
    const lock = JSON.parse(readFileSync(join(ROOT, 'package-lock.json'), 'utf8')) as {
      packages: Record<string, { version: string }>;
    };
    const version = lock.packages['node_modules/@playwright/test'].version;
    const ci = parsed.find(([n]) => n === 'ci.yml')![1];
    for (const job of ['visual', 'e2e']) {
      const container = ci.jobs[job]?.container;
      const image = typeof container === 'string' ? container : container?.image;
      expect(image, `ci.yml › ${job} must run in the Playwright container`).toBe(
        `mcr.microsoft.com/playwright:v${version}-noble`,
      );
    }
  });

  it('sets up a Node every installed package accepts', () => {
    // vitest 5 requires Node ^22.12.0 and CI ran Node 20 from #105 to #124: it
    // passed until a test failed, when vitest's own error formatter called
    // Map.groupBy, absent before Node 21, and hid the failure behind a TypeError
    // (SPEC-0003 R13). Each setup-node names a major with `check-latest: true`,
    // so what runs is that major's newest release (nodeMajorAccepts).
    const lock = JSON.parse(readFileSync(join(ROOT, 'package-lock.json'), 'utf8')) as {
      packages: Record<string, { engines?: { node?: string }; os?: string[] }>;
    };
    const ranges = Object.entries(lock.packages)
      .filter(
        ([path, pkg]) => (path === '' || path.startsWith('node_modules/')) && pkg.engines?.node,
      )
      .filter(([, pkg]) => installsOnLinux(pkg.os))
      .map(([path, pkg]) => [path || 'package.json', pkg.engines!.node!] as const);
    const versions = parsed.flatMap(([name, wf]) =>
      Object.entries(wf.jobs ?? {}).flatMap(([job, j]) =>
        (j.steps ?? [])
          .filter((s) => s.uses?.startsWith('actions/setup-node@'))
          .map((s) => [`${name} › ${job}`, String(s.with?.['node-version'])] as const),
      ),
    );
    expect(versions.length).toBeGreaterThan(0);
    const vitest = ranges.find(([p]) => p === 'node_modules/vitest');
    expect(vitest, 'vitest declares its engines').toBeDefined();
    for (const [where, version] of versions) {
      expect(version, `${where} pins a major`).toMatch(/^\d+$/);
      const refused = ranges
        .filter(([, r]) => !nodeMajorAccepts(Number(version), r))
        .map(([p]) => p);
      expect(
        refused,
        `${where} runs the newest Node ${version} (also checked as the local ${process.versions.node} when that is a ${version}), which these refuse`,
      ).toEqual([]);
    }
  });

  it('reads an engines range the way npm does, upper bounds included', () => {
    // Round 1 of #127: reading only the first comparator let `~22.1.0` pass on
    // Node 22 and failed a hyphen range that accepts it.
    const cases: [string, number, boolean][] = [
      ['^22.12.0 || ^24.0.0 || >=26.0.0', 22, true],
      ['^22.12.0 || ^24.0.0 || >=26.0.0', 20, false],
      ['>=18.0.0 <22', 22, false],
      ['~22.1.0', 22, false],
      ['22.1.0', 22, false],
      ['>22', 22, false],
      ['20 - 22', 22, true],
      ['x', 22, true],
      ['<23', 22, true],
      ['>= 20.0.0', 22, true],
    ];
    for (const [range, major, want] of cases) {
      expect(nodeMajorAccepts(major, range), `${range} on Node ${major}`).toBe(want);
    }
  });

  it('takes the local Node as an argument, so both sides of that check can be tested', () => {
    // A floor above the newest real 22 must fail when the local Node is a 22,
    // and the major alone decides when it is not (follow-up from #127).
    expect(nodeMajorAccepts(22, '>=22.99.0', '22.5.0')).toBe(false);
    expect(nodeMajorAccepts(22, '>=22.99.0', '24.1.0')).toBe(true);
    expect(nodeMajorAccepts(22, '^22.12.0', '22.13.0')).toBe(true);
  });

  it('compares what package.json promises with what a package accepts, range against range', () => {
    // A fixed sample list stopped checking once the floor was raised past it
    // (`^22.20.0` promises none of 22.12, 22.13 or 23), and sampling only each
    // floor missed a ceiling above an open top.
    const root = '^22.13.0 || ^24.0.0 || >=26.0.0';
    expect(promisesOnlyAccepted(root, '>=22.12.0')).toBe(true);
    expect(promisesOnlyAccepted(root, '^18.18.0 || ^20.9.0 || >=21.1.0')).toBe(true);
    expect(promisesOnlyAccepted('^22.12.0', '^22.13.0')).toBe(false);
    expect(promisesOnlyAccepted('^22.20.0', '^22.13.0')).toBe(true);
    expect(promisesOnlyAccepted('>=26.0.0', '<27')).toBe(false);
    expect(promisesOnlyAccepted(root, '^22.13.0 || ^24.0.0')).toBe(false);
  });

  it('checks every package that installs on Linux, negated os lists included', () => {
    expect(installsOnLinux(undefined)).toBe(true);
    expect(installsOnLinux(['linux', 'darwin'])).toBe(true);
    expect(installsOnLinux(['win32'])).toBe(false);
    expect(installsOnLinux(['!win32'])).toBe(true);
    expect(installsOnLinux(['!linux'])).toBe(false);
    expect(installsOnLinux(['any'])).toBe(true);
  });

  it('installs the newest release of the major it names, so the check above is about what runs', () => {
    for (const [name, wf] of parsed) {
      for (const [job, j] of Object.entries(wf.jobs ?? {})) {
        for (const step of (j.steps ?? []).filter((s) =>
          s.uses?.startsWith('actions/setup-node@'),
        )) {
          expect(step.with?.['check-latest'], `${name} › ${job}`).toBe(true);
        }
      }
    }
  });

  it('reads every workflow file, .yaml as well as .yml', () => {
    expect(workflows.map(([f]) => f).sort()).toEqual(
      readdirSync(DIR)
        .filter((f) => /\.ya?ml$/.test(f))
        .sort(),
    );
  });

  it('declares the Node this repo needs, so a local install says so too', () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as {
      engines?: { node?: string };
    };
    expect(pkg.engines?.node).toBeDefined();
    expect(nodeMajorAccepts(20, pkg.engines!.node!)).toBe(false);
    // No wider than what is installed: a version the root range promises must
    // be one every Linux package accepts (22.12 was promised and eslint's
    // visitor-keys needs 22.13 — review round 2 of #127).
    const lock = JSON.parse(readFileSync(join(ROOT, 'package-lock.json'), 'utf8')) as {
      packages: Record<string, { engines?: { node?: string }; os?: string[] }>;
    };
    const installed = Object.entries(lock.packages).filter(
      ([path, pkg]) =>
        path.startsWith('node_modules/') && pkg.engines?.node && installsOnLinux(pkg.os),
    );
    const promised = pkg.engines!.node!;
    const refuse = installed
      .filter(([, p]) => !promisesOnlyAccepted(promised, p.engines!.node!))
      .map(([n, p]) => `${n} (${p.engines!.node})`);
    expect(refuse, `package.json promises ${promised}`).toEqual([]);
  });

  it('fails a test that passed only on retry (CON-VER-008)', async () => {
    // The config as Playwright reads it, not its source text: a regex passed
    // whatever the expression evaluated to (follow-up from #127).
    const load = async (ci: string) => {
      vi.stubEnv('CI', ci);
      vi.resetModules();
      return (await import('../../playwright.config')).default;
    };
    try {
      const inCi = await load('true');
      expect(inCi.retries).toBeGreaterThan(0);
      expect(inCi.failOnFlakyTests).toBe(true);
      expect((await load('')).failOnFlakyTests).toBe(false);
    } finally {
      vi.unstubAllEnvs();
      vi.resetModules();
    }
  });

  it('the checks job checks out full history, so the spec-discipline diff has a base', () => {
    const ci = parsed.find(([n]) => n === 'ci.yml')![1];
    const checkout = (ci.jobs.checks.steps ?? []).find((s) =>
      s.uses?.startsWith('actions/checkout@'),
    );
    expect(checkout?.with?.['fetch-depth']).toBe(0);
  });
});
