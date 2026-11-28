import { parsePeriod, type ArcModel } from '@/lib/arc';

/**
 * What each era on the arc opens (SPEC-0006 R4, R15): the content the site
 * already holds about that industry, gathered, never written for it. Pure and
 * generic over the content shapes, like src/lib/arc.ts, so a panel can only
 * show what the record says.
 */
type Beat<D> = { domain?: D; title: string };
type PanelRole<D, T> = { company: string; title: string; period: string; domain?: D; track: T };
type PanelTurningPoint<D> = { year: number; title: string; domain: D };
type PanelProject<D> = { id: string; title: string; domain?: D };
type PanelFrame<D> = { domain?: D };

export type PanelSources<D extends string, T extends string, B, F> = {
  beats: readonly B[];
  roles: readonly PanelRole<D, T>[];
  turningPoints: readonly PanelTurningPoint<D>[];
  projects: readonly PanelProject<D>[];
  caseStudies: readonly { slug: string; projectId: string }[];
  frames: readonly F[];
};

export type ArcPanel<D extends string, T extends string, B, F> = {
  /** `arc-<industry>`: the hash that opens it. */
  id: string;
  domain?: D;
  track: T;
  alongside: boolean;
  companies: string[];
  from: number;
  to: number;
  present: boolean;
  beats: B[];
  roles: { company: string; title: string; period: string }[];
  turningPoints: { year: number; title: string; href: string }[];
  /** `href` only where the project has a page. */
  projects: { id: string; title: string; href?: string }[];
  frames: F[];
};

export function arcPanels<
  D extends string,
  T extends string,
  B extends Beat<D>,
  F extends PanelFrame<D>,
>(model: ArcModel<D, T>, sources: PanelSources<D, T, B, F>): ArcPanel<D, T, B, F>[] {
  // Every era, in the order each began; a lane's eras already run in order.
  const eras = model.lanes
    .flatMap((lane) => lane.eras.map((era) => ({ lane, era })))
    .sort((a, b) => a.era.from - b.era.from);

  const seen = new Set<string>();
  for (const { era } of eras) {
    const key = String(era.domain);
    if (seen.has(key)) {
      throw new Error(
        `The industry ${key} is two eras on the arc; a panel id names one, so which panel a link opens needs a decision (SPEC-0006 R15).`,
      );
    }
    seen.add(key);
  }

  // Each beat once, in the first panel of its industry (R4); a beat with no
  // panel fails rather than silently leaving the page.
  for (const beat of sources.beats) {
    if (!eras.some(({ era }) => era.domain === beat.domain)) {
      throw new Error(
        `The beat "${beat.title}" belongs to ${String(beat.domain)}, which has no panel on the arc; it would vanish from the page (SPEC-0006 R4).`,
      );
    }
  }

  return eras.map(({ lane, era }) => {
    const mine = <X extends { domain?: D }>(xs: readonly X[]) =>
      xs.filter((x) => x.domain === era.domain);
    return {
      id: `arc-${era.domain ?? 'other'}`,
      domain: era.domain,
      track: lane.track,
      alongside: lane.alongside,
      companies: era.companies,
      from: era.from,
      to: era.to,
      present: era.present,
      beats: mine(sources.beats),
      roles: sources.roles
        .filter((r) => r.domain === era.domain && r.track === lane.track)
        // In the order they began: the content keeps the journey's newest first.
        .sort((a, b) => parsePeriod(a.period).start - parsePeriod(b.period).start)
        .map(({ company, title, period }) => ({ company, title, period })),
      turningPoints: mine(sources.turningPoints).map(({ year, title }) => ({
        year,
        title,
        href: `#tp-${year}`,
      })),
      projects: mine(sources.projects).map(({ id, title }) => {
        const page = sources.caseStudies.find((c) => c.projectId === id);
        return { id, title, href: page ? `/work/${page.slug}/` : undefined };
      }),
      frames: mine(sources.frames),
    };
  });
}
