import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * How the site is kept, for the footer (SPEC-0010 R12): the pull request the
 * last change came from, and the specs and numbered rules in force. Read from
 * the repository when the site is built, never typed. Server-only: Contact is
 * rendered at build time and nowhere in the browser.
 */
export type Pulse = { pr: number | null; specs: number; rules: number };

const RULE = /^- \*\*R\d+\.\*\*/gm;

/** Pure: a squash merge records its pull request at the end of its subject, "… (#122)". */
export function pulseOf(subject: string | null, specs: readonly string[]): Pulse {
  const pr = subject ? /\(#(\d+)\)\s*$/.exec(subject) : null;
  return {
    pr: pr ? Number(pr[1]) : null,
    specs: specs.length,
    rules: specs.reduce((n, text) => n + (text.match(RULE)?.length ?? 0), 0),
  };
}

/**
 * This checkout's pulse. Where git cannot answer, the subject is unknown and no
 * pull request is named. The spec files are part of the repository, so a
 * missing specs/ folder is a broken checkout and fails the build on purpose.
 */
export function readPulse(root = process.cwd()): Pulse {
  let subject: string | null = null;
  try {
    subject = execFileSync('git', ['log', '-1', '--format=%s'], {
      cwd: root,
      encoding: 'utf8',
    }).trim();
  } catch {
    subject = null;
  }
  const dir = join(root, 'specs');
  const specs = readdirSync(dir)
    .filter((f) => /^\d{4}-.*\.md$/.test(f))
    .map((f) => readFileSync(join(dir, f), 'utf8'));
  return pulseOf(subject, specs);
}
