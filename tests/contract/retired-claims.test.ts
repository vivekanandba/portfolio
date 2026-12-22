import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

/**
 * Three figures were withdrawn on 2026-12-22 because no record supports them as
 * the site stated them (SPEC-0010, ADR-0008). They came from an old résumé, which
 * may be copied from again, so this refuses them by name. A figure returns only
 * with a source, in the same change that edits this list.
 */
const SRC = resolve(__dirname, '../../src');
const RETIRED: [string, RegExp][] = [
  ['daily request volume', /430\s?k|430,000/i],
  ['chunk latency', /(?:<|sub-|under )\s?100\s?ms/i],
  [
    'Gadjoy efficiency lift',
    /80%[^'"`\n]{0,40}efficiency|efficiency[^'"`\n]{0,40}80%|80%[^\n]{0,20}label: '[^']*efficiency/i,
  ],
];

const files = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).filter((f) =>
  /\.(tsx?|md)$/.test(f),
);

describe('retired claims', () => {
  it.each(RETIRED)('states no %s anywhere in src/', (_, pattern) => {
    expect(files.length).toBeGreaterThan(50);
    const hits = files.flatMap((f) =>
      readFileSync(join(SRC, f), 'utf8')
        .split('\n')
        .flatMap((line, i) => (pattern.test(line) ? [`${f}:${i + 1}`] : [])),
    );
    expect(hits).toEqual([]);
  });
});
