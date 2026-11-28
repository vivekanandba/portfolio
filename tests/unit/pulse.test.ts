import { describe, it, expect } from 'vitest';
import { pulseOf } from '@/lib/pulse';

/**
 * The footer's pulse (SPEC-0010 R12): read from the repository, never typed.
 * Pure over a commit subject and the spec files' text, so each branch is
 * visible; tests/contract/pulse.test.ts reads this checkout.
 */
const spec = (rules: number) =>
  Array.from({ length: rules }, (_, i) => `- **R${i + 1}.** A rule.\n  Continued.`).join('\n');

describe('pulseOf', () => {
  it('names the pull request a squash merge records at the end of its subject', () => {
    expect(pulseOf('feat: a rail (SPEC-0005 R8) (#122)', [spec(8)]).pr).toBe(122);
  });

  it('names none where the subject records none, rather than guessing', () => {
    for (const subject of ['Merge abc into def', 'fix: ref #12 in the middle', '', null]) {
      expect(pulseOf(subject, [spec(1)]).pr, String(subject)).toBeNull();
    }
  });

  it('counts the specs and their numbered rules from the files themselves', () => {
    const p = pulseOf('x (#1)', [spec(8), spec(16), '# Index, no rules\n\n- **Not a rule.**']);
    expect([p.specs, p.rules]).toEqual([3, 24]);
  });
});
