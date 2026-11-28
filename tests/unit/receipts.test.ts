import { describe, it, expect } from 'vitest';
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
    });
  });

  it('counts a document the project cites, and links it as the source', () => {
    expect(resolveReceipt({ caseStudy: 'rig', doc: 'Type certificate TC-9' }, lookup)).toEqual({
      counts: 'Type certificate TC-9',
      where: { label: 'The test rig', href: '/work/rig/' },
      source: { label: 'registry.example.org', href: 'https://registry.example.org/tc-9' },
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
    });
  });

  it('fails the build on a receipt that points at nothing, naming what is missing', () => {
    expect(() => resolveReceipt({ caseStudy: 'nope', metrics: ['1'] }, lookup)).toThrow(/nope/);
    expect(() => resolveReceipt({ caseStudy: 'rig', metrics: ['99 kN'] }, lookup)).toThrow(
      /99 kN.*rig/s,
    );
    expect(() => resolveReceipt({ caseStudy: 'rig', doc: 'Missing' }, lookup)).toThrow(/Missing/);
    expect(() => resolveReceipt({ patent: 'EP1' }, lookup)).toThrow(/EP1/);
  });
});
