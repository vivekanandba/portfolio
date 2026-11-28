import { describe, it, expect } from 'vitest';
import {
  caseStudies,
  caseStudyStart,
  profile,
  projects,
  roles,
  strip,
  turningPoints,
} from '@/content';
import { arcModel } from '@/lib/arc';
import { arcPanels } from '@/lib/arc-panels';
import { disciplineOf } from '@/lib/domain';
import { resolveStrip } from '@/lib/strip';

/**
 * Today's content through the panels (SPEC-0006 R4, R15). The unit tests prove
 * the rules on invented careers; this proves the published record: every beat
 * shown once, every project of a discipline in exactly one panel, and no
 * panel showing a photograph that is not its own era's.
 */
describe('the arc’s panels, from today’s content', () => {
  const frames = resolveStrip(strip, { caseStudies, projects, caseStudyStart });
  const panels = arcPanels(arcModel(roles, new Date('2026-10-02T00:00:00Z')), {
    beats: profile.arc,
    roles,
    turningPoints,
    projects,
    caseStudies,
    frames,
  });

  it('is five panels, one per industry, in the order each began', () => {
    expect(panels.map((p) => p.id)).toEqual([
      'arc-aerospace',
      'arc-entrepreneurial',
      'arc-rail',
      'arc-healthcare-robotics',
      'arc-ai-native',
    ]);
  });

  it('shows every beat exactly once', () => {
    const shown = panels.flatMap((p) => p.beats.map((b) => b.title));
    expect(shown.sort()).toEqual(profile.arc.map((b) => b.title).sort());
  });

  it('puts every project of a discipline in exactly one panel, and community work in none', () => {
    const shown = panels.flatMap((p) => p.projects.map((x) => x.id));
    expect(new Set(shown).size).toBe(shown.length);
    const expected = projects.filter((p) => disciplineOf(p.domain) !== null).map((p) => p.id);
    expect(shown.sort()).toEqual(expected.sort());
    // Every one of them has a page today, so every one is a link.
    for (const p of panels.flatMap((x) => x.projects)) expect(p.href, p.id).toMatch(/^\/work\//);
  });

  it('shows each photograph in its own era only, and rail with none', () => {
    for (const p of panels) for (const f of p.frames) expect(f.domain, f.file).toBe(p.domain);
    expect(panels.find((p) => p.id === 'arc-rail')!.frames).toEqual([]);
    expect(panels.find((p) => p.id === 'arc-aerospace')!.frames.length).toBeGreaterThan(0);
  });
});
