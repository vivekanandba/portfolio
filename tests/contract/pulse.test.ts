import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { readPulse } from '@/lib/pulse';

/** The pulse read from this checkout (SPEC-0010 R12): every feature spec, every numbered rule. */
describe('the pulse, from this repository', () => {
  it('counts every feature spec and every numbered rule in them', () => {
    const files = readdirSync('specs').filter((f) => /^\d{4}-.*\.md$/.test(f));
    // Counted independently of the code: any "**R<n>.**" anywhere on a line,
    // so a rule written another way (indented, mid-line) is a mismatch here
    // rather than a rule the footer quietly leaves out.
    const rules = files
      .flatMap((f) => readFileSync(`specs/${f}`, 'utf8').split('\n'))
      .filter((line) => /\*\*R\d+\.\*\*/.test(line)).length;
    const p = readPulse();
    expect(p.specs).toBe(files.length);
    expect(p.rules).toBe(rules);
    expect(p.specs).toBeGreaterThanOrEqual(12);
  });
});
