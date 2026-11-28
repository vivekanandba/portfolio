import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { readPulse } from '@/lib/pulse';

/** The pulse read from this checkout (SPEC-0010 R12): every feature spec, every numbered rule. */
describe('the pulse, from this repository', () => {
  it('counts every feature spec and every numbered rule in them', () => {
    const files = readdirSync('specs').filter((f) => /^\d{4}-.*\.md$/.test(f));
    const rules = files
      .map((f) => readFileSync(`specs/${f}`, 'utf8').match(/^- \*\*R\d+\.\*\*/gm)?.length ?? 0)
      .reduce((a, b) => a + b, 0);
    const p = readPulse();
    expect(p.specs).toBe(files.length);
    expect(p.rules).toBe(rules);
    expect(p.specs).toBeGreaterThanOrEqual(12);
  });
});
