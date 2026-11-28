import { describe, it, expect } from 'vitest';
import { arcModel, monthIndex } from '@/lib/arc';
import { arcPanels } from '@/lib/arc-panels';

/**
 * What each era's panel holds (SPEC-0006 R4, R15): derived from content the
 * site already has, never written for it. Invented careers, the shape of the
 * real one; tests/contract/arc-panels.test.ts runs today's content.
 */
const at = new Date('2026-10-02T00:00:00Z');
const role = (
  company: string,
  period: string,
  domain: string,
  track: string,
  aside?: string,
  title = 'Engineer',
) => ({ company, period, domain, track, aside, title });

const career = [
  role('A1', 'Aug 2011 – Dec 2012', 'aero', 'Mechanical'),
  role('A2', 'Jan 2013 – Jan 2018', 'aero', 'Mechanical'),
  role('R', 'Jan 2018 – Jan 2021', 'rail', 'Mechanical'),
  role('H', 'Nov 2020 – Nov 2024', 'health', 'Programming'),
  role('P', 'Nov 2024 – Present', 'ai', 'Programming'),
  role('V', 'Nov 2016 – Present', 'venture', 'Electronics', 'Side venture', 'Founder'),
];
const beat = (domain: string, title: string) => ({
  domain,
  title,
  phase: title,
  body: `${title}.`,
});
const sources = {
  beats: [
    beat('aero', 'Mechanical'),
    beat('venture', 'The venture'),
    beat('venture', 'Hardware'),
    beat('health', 'Robotics'),
    beat('ai', 'Zero to one'),
  ],
  roles: career,
  turningPoints: [
    { year: 2014, title: 'First', domain: 'aero' },
    { year: 2017, title: 'Second', domain: 'venture' },
    { year: 2021, title: 'Third', domain: 'community' },
  ],
  projects: [
    { id: 'p-aero', title: 'Nose cone', domain: 'aero' },
    { id: 'p-rail', title: 'Bogie', domain: 'rail' },
    { id: 'p-ai', title: 'App', domain: 'ai' },
    { id: 'p-free', title: 'Map', domain: 'community' },
  ],
  caseStudies: [
    { slug: 'nose-cone', projectId: 'p-aero' },
    { slug: 'app', projectId: 'p-ai' },
  ],
  frames: [
    { file: 'media/a.jpg', domain: 'aero' },
    { file: 'media/b.jpg', domain: 'aero' },
    { file: 'media/v.jpg', domain: 'venture' },
    { file: 'media/m.jpg', domain: 'community' },
  ],
};
const panels = () => arcPanels(arcModel(career, at), sources);

describe('arcPanels', () => {
  it('gives every industry on the arc one panel, in the order each began', () => {
    expect(panels().map((p) => p.id)).toEqual([
      'arc-aero',
      'arc-venture',
      'arc-rail',
      'arc-health',
      'arc-ai',
    ]);
    const [aero, venture, rail] = panels();
    expect([aero.track, aero.alongside, aero.companies]).toEqual([
      'Mechanical',
      false,
      ['A1', 'A2'],
    ]);
    expect([venture.track, venture.alongside]).toEqual(['Electronics', true]);
    // The era's own span, not its lane's: rail began in 2018 and yields in November 2020.
    expect([rail.from, rail.to, rail.present]).toEqual([
      monthIndex(2018, 1),
      monthIndex(2020, 11),
      false,
    ]);
  });

  it('opens each panel with its beat, once each, and gives an industry without one none', () => {
    const byId = Object.fromEntries(panels().map((p) => [p.id, p.beats.map((b) => b.title)]));
    expect(byId).toEqual({
      'arc-aero': ['Mechanical'],
      'arc-venture': ['The venture', 'Hardware'],
      'arc-rail': [],
      'arc-health': ['Robotics'],
      'arc-ai': ['Zero to one'],
    });
  });

  it('fails the build on a beat whose industry has no panel, rather than dropping it', () => {
    const lost = { ...sources, beats: [...sources.beats, beat('community', 'Giving back')] };
    expect(() => arcPanels(arcModel(career, at), lost)).toThrow(/Giving back.*community.*panel/s);
  });

  it('lists the roles in the era, with their periods', () => {
    const [aero, venture] = panels();
    expect(aero.roles).toEqual([
      { company: 'A1', title: 'Engineer', period: 'Aug 2011 – Dec 2012' },
      { company: 'A2', title: 'Engineer', period: 'Jan 2013 – Jan 2018' },
    ]);
    expect(venture.roles.map((r) => r.title)).toEqual(['Founder']);
  });

  it('lists an era’s roles in the order they began, whatever order the content keeps', () => {
    // The journey lists newest first; a panel reads its era left to right.
    const newestFirst = [...career].reverse();
    const [aero] = arcPanels(arcModel(newestFirst, at), { ...sources, roles: newestFirst });
    expect(aero.roles.map((r) => r.company)).toEqual(['A1', 'A2']);
  });

  it('links its turning points to their records and its projects to their pages', () => {
    const [aero, venture, rail, , ai] = panels();
    expect(aero.turningPoints).toEqual([{ year: 2014, title: 'First', href: '#tp-2014' }]);
    expect(venture.turningPoints.map((t) => t.href)).toEqual(['#tp-2017']);
    expect(aero.projects).toEqual([{ id: 'p-aero', title: 'Nose cone', href: '/work/nose-cone/' }]);
    // A project with no page is listed, unlinked.
    expect(rail.projects).toEqual([{ id: 'p-rail', title: 'Bogie', href: undefined }]);
    expect(ai.projects.map((p) => p.href)).toEqual(['/work/app/']);
  });

  it('shows the era’s photographs, and an era without one gets none borrowed', () => {
    const byId = Object.fromEntries(panels().map((p) => [p.id, p.frames.map((f) => f.file)]));
    expect(byId['arc-aero']).toEqual(['media/a.jpg', 'media/b.jpg']);
    expect(byId['arc-venture']).toEqual(['media/v.jpg']);
    expect(byId['arc-rail']).toEqual([]);
  });

  it('leaves work in no discipline out of every panel', () => {
    const all = panels();
    expect(all.flatMap((p) => p.projects.map((x) => x.id))).not.toContain('p-free');
    expect(all.flatMap((p) => p.turningPoints.map((t) => t.year))).not.toContain(2021);
    expect(all.flatMap((p) => p.frames.map((f) => f.file))).not.toContain('media/m.jpg');
  });

  it('fails the build when one industry is two eras, since a panel id must name one', () => {
    const split = [
      role('A1', 'Jan 2011 – Dec 2012', 'aero', 'Mechanical'),
      role('R', 'Jan 2013 – Dec 2014', 'rail', 'Mechanical'),
      role('A2', 'Jan 2015 – Present', 'aero', 'Mechanical'),
    ];
    expect(() => arcPanels(arcModel(split, at), { ...sources, beats: [] })).toThrow(
      /aero.*two eras/s,
    );
  });
});
