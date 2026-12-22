import { describe, it, expect } from 'vitest';
import { caseStudies, patents, profile } from '@/content';
import { resolveReceipt } from '@/lib/receipts';

/**
 * The hero's numbers and their receipts (SPEC-0006 R16), from today's content.
 * The number must be in what the receipt cites, and the numbers with no public
 * record are pinned here, so one gaining or losing a source is read in a diff.
 */
describe('the hero’s receipts', () => {
  const receipts = profile.heroProofs.map((p) => ({
    proof: p,
    receipt: resolveReceipt(p.receipt, { caseStudies, patents }),
  }));

  it('gives every headline number a receipt that resolves', () => {
    expect(receipts).toHaveLength(4);
    // The production number has one source of truth.
    expect(profile.heroProofs[0].value).toBe(profile.heroStat.value);
  });

  it('cites a record that states every figure on the card', () => {
    // Each figure in the value and the label — 430k, 100ms, 15,000+, 4.7 —
    // must be in what the receipt counts, not only the card's first word.
    for (const { proof, receipt } of receipts) {
      const figures = `${proof.value} ${proof.label}`.match(/\d[\d.,]*\d|\d/g) ?? [];
      for (const f of figures) expect(receipt.counts, `${proof.value}: ${f}`).toContain(f);
    }
  });

  it('cites, for each card, the record that is about it', () => {
    // Pinned: a receipt pointing at the wrong project, document or patent is a
    // diff someone reads, since a word like "FDA" or "US" matches many records.
    const cited = Object.fromEntries(
      receipts.map(({ proof, receipt }) => [proof.value, receipt.where.href]),
    );
    expect(cited).toEqual({
      '430k/day': '/work/playground/',
      'FDA-cleared': '/work/gcp-telemetry/',
      'US patent': '#credentials',
      '15,000+ repairs': '/work/gadjoy/',
    });
    const counts = (v: string) => receipts.find((r) => r.proof.value === v)!.receipt.counts;
    expect(counts('FDA-cleared')).toMatch(/^FDA 510\(k\) clearance K213279/);
    expect(counts('US patent')).toMatch(/^US12343195B2 · /);
  });

  it('links a public source where one is held, over http(s) only', () => {
    for (const { proof, receipt } of receipts) {
      if (receipt.source) expect(receipt.source.href, proof.value).toMatch(/^https?:\/\//);
    }
  });

  it('has no public record for these, today — a list to close, not to grow', () => {
    expect(receipts.filter((r) => r.receipt.source === null).map((r) => r.proof.value)).toEqual([
      '430k/day',
    ]);
  });

  it('says which figure its source does not vouch for', () => {
    // Google's listing carries the rating and the reviews. The repair count is
    // my own estimate, and gadjoy.in says the same of it.
    const gadjoy = receipts.find((r) => r.proof.value === '15,000+ repairs')!.receipt;
    expect(gadjoy.source?.href).toBe('https://maps.google.com/?cid=17988823238113087345');
    expect(gadjoy.estimates).toEqual(['15,000+']);
    expect(receipts.filter((r) => r.receipt.estimates.length > 0)).toHaveLength(1);
  });
});
