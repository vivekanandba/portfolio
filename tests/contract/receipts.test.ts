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

  it('cites a record that states the number', () => {
    for (const { proof, receipt } of receipts) {
      // The claim's first word: 430k, FDA, US, 15,000+.
      const lead = proof.value.split(/[\s/-]/)[0];
      expect(receipt.counts, proof.value).toContain(lead);
    }
  });

  it('links a public source where one is held, over http(s) only', () => {
    for (const { proof, receipt } of receipts) {
      if (receipt.source) expect(receipt.source.href, proof.value).toMatch(/^https?:\/\//);
    }
  });

  it('has no public record for these, today — a list to close, not to grow', () => {
    expect(receipts.filter((r) => r.receipt.source === null).map((r) => r.proof.value)).toEqual([
      '430k/day',
      '15,000+ repairs',
    ]);
  });
});
