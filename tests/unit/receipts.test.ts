import { describe, it, expect } from 'vitest';
import { receiptRefSchema } from '@/content/schema';
import { resolveReceipt } from '@/lib/receipts';

/**
 * A receipt is a reference into records the site already holds (SPEC-0006
 * R16): this resolves it, and refuses one that points at nothing. Invented
 * records; tests/contract/receipts.test.ts runs the hero's own.
 */
const lookup = {
  caseStudies: [
    {
      slug: 'rig',
      title: 'The test rig',
      metrics: [{ value: '40 kN', label: 'proof load' }],
      results: [{ value: '<2 µm', label: 'runout held' }],
      docs: [
        { label: 'Type certificate TC-9', href: 'https://registry.example.org/tc-9' },
        { label: 'Test report (PDF)', file: 'docs/rig-report.pdf' },
      ],
    },
  ],
  patents: [
    {
      title: 'A rig',
      reference: 'US123B2 · granted 2024',
      href: 'https://patents.example.org/US123B2',
    },
  ],
};

describe('resolveReceipt', () => {
  it('counts a project’s own metrics, from its metrics or its results, and says no record is linked', () => {
    expect(resolveReceipt({ caseStudy: 'rig', metrics: ['40 kN', '<2 µm'] }, lookup)).toEqual({
      counts: '40 kN proof load · <2 µm runout held',
      where: { label: 'The test rig', href: '/work/rig/' },
      source: null,
      estimates: [],
    });
  });

  it('sources metrics to a document the project cites, and says which value is my own estimate', () => {
    const ref = {
      caseStudy: 'rig',
      metrics: ['40 kN', '<2 µm'],
      source: 'Type certificate TC-9',
      estimates: ['<2 µm'],
    };
    expect(receiptRefSchema.parse(ref)).toEqual(ref);
    const r = resolveReceipt(ref, lookup);
    expect(r.source).toEqual({
      label: 'registry.example.org',
      href: 'https://registry.example.org/tc-9',
    });
    expect(r.estimates).toEqual(['<2 µm']);
  });

  it('refuses a metric source the project does not cite, a local file, and an estimate it does not count', () => {
    const base = { caseStudy: 'rig', metrics: ['40 kN'] };
    expect(() => resolveReceipt({ ...base, source: 'TC-10' }, lookup)).toThrow(/TC-10/);
    expect(() => resolveReceipt({ ...base, source: 'Test report (PDF)' }, lookup)).toThrow(
      /not a public record/,
    );
    expect(() => resolveReceipt({ ...base, estimates: ['<2 µm'] }, lookup)).toThrow(/<2 µm/);
  });

  it('counts a document the project cites, and links it as the source', () => {
    expect(resolveReceipt({ caseStudy: 'rig', doc: 'Type certificate TC-9' }, lookup)).toEqual({
      counts: 'Type certificate TC-9',
      where: { label: 'The test rig', href: '/work/rig/' },
      source: { label: 'registry.example.org', href: 'https://registry.example.org/tc-9' },
      estimates: [],
    });
  });

  it('refuses a local file as a public record: a receipt’s source is somewhere else to check', () => {
    expect(() => resolveReceipt({ caseStudy: 'rig', doc: 'Test report (PDF)' }, lookup)).toThrow(
      /Test report.*not a public record/s,
    );
  });

  it('counts a patent by its reference, where the credentials are, sourced to its registry', () => {
    expect(resolveReceipt({ patent: 'US123B2' }, lookup)).toEqual({
      counts: 'US123B2 · granted 2024',
      where: { label: 'Patents, certifications & education', href: '#credentials' },
      source: { label: 'patents.example.org', href: 'https://patents.example.org/US123B2' },
      estimates: [],
    });
  });

  it('fails the build on a receipt that points at nothing, naming what is missing', () => {
    expect(() => resolveReceipt({ caseStudy: 'nope', metrics: ['1'] }, lookup)).toThrow(/nope/);
    expect(() => resolveReceipt({ caseStudy: 'rig', metrics: ['99 kN'] }, lookup)).toThrow(
      /99 kN.*rig/s,
    );
    expect(() => resolveReceipt({ caseStudy: 'rig', doc: 'Missing' }, lookup)).toThrow(/Missing/);
    expect(() => resolveReceipt({ patent: 'EP1' }, lookup)).toThrow(/EP1/);
    // A patent is named by its whole identifier: a prefix is a different patent.
    expect(() => resolveReceipt({ patent: 'US12' }, lookup)).toThrow(/US12/);
  });

  it('refuses a reference that mixes two kinds, rather than keeping one and dropping the rest', () => {
    // Found in review of #121: a `doc` added to a metrics receipt was silently dropped.
    for (const mixed of [
      { caseStudy: 'rig', metrics: ['40 kN'], doc: 'Type certificate TC-9' },
      { patent: 'US123B2', caseStudy: 'rig', metrics: ['40 kN'] },
      { caseStudy: 'rig', doc: 'Type certificate TC-9', note: 'extra' },
    ]) {
      expect(receiptRefSchema.safeParse(mixed).success, JSON.stringify(mixed)).toBe(false);
    }
    expect(receiptRefSchema.safeParse({ patent: 'US123B2' }).success).toBe(true);
  });
});
