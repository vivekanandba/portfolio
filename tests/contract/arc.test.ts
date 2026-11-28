import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { profile, roles } from '@/content';
import { HANDOVER_TOLERANCE_MONTHS, arcModel, arcSentence, parsePeriod, yearOf } from '@/lib/arc';
import { domainLabel } from '@/lib/domain';

/**
 * The real roles through the arc model (SPEC-0006 R9). The unit tests prove the
 * arithmetic on invented careers; this proves the published record still draws
 * as one unbroken primary lane with one venture alongside — so a future role
 * that overlaps by a year fails here, in words, before anything is drawn.
 */
describe('the arc, drawn from today’s roles', () => {
  const model = arcModel(roles, new Date('2026-10-02T00:00:00Z'));

  it('parses every period', () => {
    for (const r of roles) expect(() => parsePeriod(r.period), r.company).not.toThrow();
  });

  it('is one primary lane: every primary role drawn, every handover inside the tolerance', () => {
    expect(model.primary).toHaveLength(roles.filter((r) => !r.aside).length);
    for (const h of model.handovers) {
      expect(h.months, `${h.from} → ${h.to}`).toBeLessThanOrEqual(HANDOVER_TOLERANCE_MONTHS);
    }
  });

  it('has no gap, so the description may say so', () => {
    expect(model.gaps).toEqual([]);
    expect(arcSentence(model, domainLabel)).toMatch(/no gap between them/);
  });

  it('runs exactly one venture alongside', () => {
    expect(model.asides.map((a) => a.company)).toEqual(
      roles.filter((r) => r.aside).map((r) => r.company),
    );
    expect(model.asides).toHaveLength(1);
  });

  it('is three disciplines in the order each began, with only electronics alongside', () => {
    expect(model.lanes.map((l) => l.track)).toEqual(['Mechanical', 'Electronics', 'Programming']);
    expect(model.lanes.map((l) => l.alongside)).toEqual([false, true, false]);
    // No handover month is drawn for the venture: none was given (CON-DATA-001).
    expect(model.lanes.map((l) => l.present)).toEqual([false, true, true]);
  });

  it('puts every role on exactly one lane: today, these', () => {
    // The published record, pinned: a role that moves lane is a decision
    // someone reads in a diff, not a recolouring nobody notices.
    expect(model.lanes.map((l) => [l.track, l.segments.map((s) => s.company)])).toEqual([
      ['Mechanical', ['Safran Engineering India', 'Legend Technologies', 'Tech Mahindra']],
      ['Electronics', ['Gadjoy Repair Services']],
      ['Programming', ['NovaSignal / NeuraSignal', 'Sanas.ai']],
    ]);
    expect(model.lanes.flatMap((l) => l.segments)).toHaveLength(roles.length);
  });

  it('names a second industry inside one discipline, and only where there is one', () => {
    const eras = model.lanes.map((l) => l.eras.map((e) => e.domain));
    expect(eras).toEqual([
      ['aerospace', 'rail'],
      ['entrepreneurial'],
      ['healthcare-robotics', 'ai-native'],
    ]);
  });

  it('starts no venture before the primary lane, so the described duration is the career’s', () => {
    // arcSentence counts from the axis start, which is the earliest role of any
    // kind. Today that is a primary role; if a venture ever began first, the
    // duration would quietly count venture-only months. This makes that day a
    // decision rather than an accident (CON-DATA-004).
    for (const a of model.asides) {
      expect(a.from, `${a.company} begins before the first primary role`).toBeGreaterThanOrEqual(
        model.primary[0].from,
      );
    }
  });

  it('starts where the hero’s breadth line starts counting', () => {
    expect(yearOf(model.axis.start)).toBe(profile.careerStartYear);
  });

  it('labels every era with a domain the palette knows', () => {
    for (const e of model.eras) {
      expect(e.domain, 'a primary role without a domain would draw a grey era').toBeDefined();
      expect(domainLabel(e.domain)).toMatch(/^[A-Z]/);
    }
  });
});

describe('the arc on paper', () => {
  it('keeps its bars when printed', () => {
    // The lanes are HTML and their bars are backgrounds, which browsers leave
    // off paper unless told otherwise; an emulated print screenshot still shows
    // them, so only the stylesheet can say (SPEC-0006 R10).
    const css = readFileSync('src/app/globals.css', 'utf8');
    const print = css.slice(css.indexOf('@media print'));
    expect(print).toMatch(/\.arc-draw\s*\{[^}]*(?<!-)print-color-adjust:\s*exact;/);
  });
});
