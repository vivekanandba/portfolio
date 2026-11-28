import Link from 'next/link';
import {
  roles as allRoles,
  caseStudies,
  caseStudyStart,
  profile,
  projects,
  strip,
  turningPoints,
} from '@/content';
import type { Domain, Role } from '@/content/schema';
import { aboutYears, arcModel, arcSentence, yearOf } from '@/lib/arc';
import { arcPanels, type ArcPanel, type PanelSources } from '@/lib/arc-panels';
import { asset } from '@/lib/asset';
import { disciplineColor, domainColor, domainLabel, domainShortLabel } from '@/lib/domain';
import { creditSource, resolveStrip, type ResolvedFrame } from '@/lib/strip';

type Beat = { domain?: Domain; phase: string; title: string; body: string };
type Frame = Pick<
  ResolvedFrame,
  'file' | 'alt' | 'credit' | 'caption' | 'year' | 'href' | 'focus'
> & {
  domain?: Domain;
};
type Track = Role['track'];
/** Everything a panel is gathered from except the roles, which the arc already has. */
type Sources = Omit<PanelSources<Domain, Track, Beat, Frame>, 'roles'>;
type Panel = ArcPanel<Domain, Track, Beat, Frame>;

type ArcProps = { roles?: readonly Role[]; now?: Date; sources?: Sources };

/** The site's own content: what every panel on the page is gathered from (R15). */
function siteSources(): Sources {
  return {
    beats: profile.arc,
    turningPoints,
    projects,
    caseStudies,
    frames: resolveStrip(strip, { caseStudies, projects, caseStudyStart }),
  };
}

// Where a photograph is cropped, as the strip crops it: a tall frame to its
// subject, never to a person (SPEC-0006 R12). Complete literals for Tailwind.
const FOCUS = { top: 'object-top', center: 'object-center', bottom: 'object-bottom' } as const;

/** Tick years are written only where they cannot collide with the edge labels. */
const LABELLED = { from: 0.08, to: 0.9 };

const pct = (fraction: number) => `${(fraction * 100).toFixed(3)}%`;
const span = (p: { from: number; to: number; present: boolean }) =>
  `${yearOf(p.from)} → ${p.present ? 'now' : yearOf(p.to - 1)}`;
/** An industry's name, or for a venture alongside, the venture's (R8). */
const label = (p: Pick<Panel, 'alongside' | 'companies' | 'domain'>) =>
  p.alongside ? p.companies.join(' · ') : domainLabel(p.domain);

/**
 * The fifteen years drawn (SPEC-0006 R8–R11): one lane per discipline on one
 * time axis, computed from `roles`; an industry inside a lane is a shade of its
 * discipline (R14), named above the bar where it begins. HTML rather than SVG,
 * so every label is text that wraps, scales and is measured by
 * tests/e2e/arc.spec.ts. Server-rendered. The only motion is the `.arc-draw`
 * clip wipe in globals.css, keyed to the reveal the section already has.
 *
 * Each industry is also a button that opens a panel below the drawing (R15).
 * The buttons and the one-at-a-time behaviour need JavaScript (ArcControl);
 * without it no button is drawn and every panel shows, stacked in time order.
 */
export function Arc({ roles = allRoles, now, sources = siteSources() }: ArcProps) {
  const model = arcModel(roles, now);
  const sentence = arcSentence(model, domainLabel);
  const panels = arcPanels(model, { ...sources, roles });
  const first = panels[0]?.id;
  const thin = model.lanes.some((l) => l.alongside);
  const shades = model.lanes.some((l) => l.eras.length > 1);
  return (
    <div className="mb-12">
      {/* The drawing. Its words are the title and description; the lanes are
          its picture and hidden from assistive tech, all but the buttons. */}
      <div className="arc-draw space-y-4" role="group" aria-labelledby="arc-title arc-desc">
        {/* One string child, so the name is exactly this. */}
        <span id="arc-title" className="sr-only">
          {`The career, ${yearOf(model.axis.start)} to now`}
        </span>
        <span id="arc-desc" className="sr-only">
          {sentence}
        </span>

        {model.lanes.map((lane) => {
          const last = lane.segments[lane.segments.length - 1];
          return (
            <div
              key={lane.track}
              data-arc-lane={lane.track}
              data-arc-alongside={lane.alongside ? '' : undefined}
              className="grid grid-cols-1 items-end gap-x-4 gap-y-1 md:grid-cols-[8.6rem_minmax(0,1fr)]"
            >
              {/* Below md the name and the span share a line; from md they
                  stack in a column beside the lane. */}
              <div
                aria-hidden="true"
                className="flex flex-wrap items-baseline justify-between gap-x-3 md:block"
              >
                <p className="text-ink flex items-center gap-2 text-xs font-semibold tracking-[0.14em] uppercase">
                  <span
                    className={`inline-block h-[9px] w-[9px] rounded-[2px] ${disciplineColor(lane.track).bg}`}
                  />
                  {lane.track}
                </p>
                <p className="tabular text-muted text-xs md:mt-0.5">
                  <span className="md:block">{span(lane)}</span>
                  <span className="md:hidden">{' · '}</span>
                  <span>{aboutYears(lane.months)}</span>
                  {/* From md the column is narrow: "alongside" takes its own line. */}
                  {lane.alongside && (
                    <>
                      <span className="md:hidden">{' · '}</span>
                      <span className="md:block">alongside</span>
                    </>
                  )}
                </p>
              </div>

              <div data-arc-track="" className="relative">
                <div aria-hidden="true" className="relative h-4">
                  {lane.eras.map((era) => (
                    <span
                      key={`${era.domain}-${era.x}`}
                      data-arc-era={era.domain}
                      style={{ left: pct(era.x), width: pct(era.w) }}
                      className="text-muted absolute top-0 block overflow-hidden pr-1 text-[11px] leading-4 font-semibold tracking-[0.12em] text-ellipsis whitespace-nowrap uppercase"
                    >
                      <span
                        className={`mr-1.5 inline-block h-[7px] w-[7px] rounded-full align-[1px] ${domainColor(era.domain).bg}`}
                      />
                      {lane.alongside ? (
                        era.companies.join(' · ')
                      ) : (
                        <>
                          <span className="lg:hidden">{domainShortLabel(era.domain)}</span>
                          <span className="hidden lg:inline">{domainLabel(era.domain)}</span>
                        </>
                      )}
                    </span>
                  ))}
                </div>
                <div
                  aria-hidden="true"
                  className={`relative mt-1 ${lane.alongside ? 'h-1.5' : 'h-4'}`}
                >
                  {/* The track: the whole axis, faint, so a lane that begins
                      late still reads as the same fifteen years. */}
                  <div className="bg-hairline/60 absolute inset-0 rounded-[3px]" />
                  {lane.segments.map((s) => (
                    <div
                      key={`${s.company}-${s.from}`}
                      data-arc-role={s.company}
                      style={{
                        left: pct(s.x),
                        // A 2px gap where one role hands to the next, so two
                        // roles in one industry stay two.
                        width: s === last ? pct(s.w) : `calc(${pct(s.w)} - 2px)`,
                      }}
                      className={`absolute inset-y-0 rounded-[3px] ${domainColor(s.domain).bg}`}
                    />
                  ))}
                </div>
                {/* One button per industry over its label and its bars (R15).
                    Withheld without JavaScript: there is nothing to open. */}
                <div data-needs-js="" data-print-hide="" className="absolute inset-0">
                  {lane.eras.map((era) => {
                    const panel = panels.find((p) => p.domain === era.domain)!;
                    return (
                      <button
                        key={panel.id}
                        type="button"
                        data-arc-open={panel.id}
                        aria-controls={panel.id}
                        aria-expanded={panel.id === first}
                        aria-label={`${label(panel)}, ${span(panel).replace(' → ', ' to ')}`}
                        style={{ left: pct(era.x), width: pct(era.w) }}
                        className="hover:bg-ink/[0.04] focus-visible:ring-accent aria-expanded:bg-ink/[0.05] aria-expanded:ring-ink/25 absolute -inset-y-1 cursor-pointer rounded-md transition-colors focus-visible:ring-2 focus-visible:outline-none aria-expanded:ring-1"
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}

        {/* The axis, under the lanes and beside nothing. The description gives
            the exact months, so it is decoration to assistive tech. */}
        <div aria-hidden="true" data-arc-axis="" className="md:pl-[9.6rem]">
          <div className="tabular text-muted relative h-6 text-xs">
            <span className="absolute top-1.5 left-0">{yearOf(model.axis.start)}</span>
            {model.ticks.map((t) => (
              <span key={t.year}>
                <span
                  data-arc-tick=""
                  style={{ left: pct(t.x) }}
                  className="bg-muted/60 absolute top-0 h-1 w-px"
                />
                {t.x > LABELLED.from && t.x < LABELLED.to && (
                  <span
                    style={{ left: pct(t.x) }}
                    className="absolute top-1.5 flex w-0 justify-center"
                  >
                    {t.year}
                  </span>
                )}
              </span>
            ))}
            <span className="absolute top-1.5 right-0">now</span>
          </div>
        </div>

        <p className="text-muted text-xs">
          Each discipline on its own lane, on one time axis.
          {thin && ' A thick bar is full-time work; a thin one ran alongside it.'}
          {shades && ' A second shade is a second industry inside the same discipline.'}
          <span data-needs-js=""> Choose one to see what I did there.</span>
        </p>
      </div>

      {/* The panels: outside the drawing, so its wipe never clips them. */}
      <div data-arc-panels="" className="mt-8 space-y-6">
        {panels.map((p) => (
          <ArcPanelView key={p.id} panel={p} open={p.id === first} />
        ))}
      </div>
    </div>
  );
}

/** One era's panel (R15). Everything in it is gathered by src/lib/arc-panels.ts. */
function ArcPanelView({ panel: p, open }: { panel: Panel; open: boolean }) {
  return (
    <article
      id={p.id}
      data-arc-panel=""
      data-open={open ? '' : undefined}
      aria-labelledby={`${p.id}-title`}
      className="arc-panel border-hairline bg-card rounded-2xl border p-6 sm:p-8"
    >
      {/* The heading carries the discipline and the span, so it never repeats a
          beat's title: two beats are named for their industry or venture. */}
      <h3
        id={`${p.id}-title`}
        className="mb-6 flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-lg font-semibold"
      >
        <span
          aria-hidden="true"
          className={`inline-block h-2.5 w-2.5 self-center rounded-full ${domainColor(p.domain).bg}`}
        />
        <span className="text-ink">{domainLabel(p.domain)}</span>
        <span className="tabular text-muted text-sm font-normal">
          <span className={`font-medium ${disciplineColor(p.track).text}`}>{p.track}</span>
          {` · ${span(p)}`}
          {p.alongside && ' · alongside'}
        </span>
      </h3>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-6">
          {p.beats.map((b) => (
            <div key={b.title}>
              <p className="text-muted mb-1 text-xs font-medium tracking-[0.18em] uppercase">
                {b.phase}
              </p>
              <h4 className="text-ink mb-2 text-lg font-semibold">{b.title}</h4>
              <p className="text-muted text-sm leading-relaxed">{b.body}</p>
            </div>
          ))}
          <PanelList title="Roles">
            {p.roles.map((r) => (
              <li key={`${r.company}-${r.period}`}>
                <p className="text-ink">{`${r.title} · ${r.company}`}</p>
                <p className="tabular text-muted">{r.period}</p>
              </li>
            ))}
          </PanelList>
        </div>
        <div className="space-y-6">
          {p.turningPoints.length > 0 && (
            <PanelList title="Turning points">
              {p.turningPoints.map((t) => (
                <li key={t.href}>
                  <a href={t.href} className="text-ink hover:text-accent">
                    <span className="tabular text-muted">{t.year}</span> · {t.title}
                  </a>
                </li>
              ))}
            </PanelList>
          )}
          {p.projects.length > 0 && (
            <PanelList title="Projects">
              {p.projects.map((x) => (
                <li key={x.id}>
                  {x.href ? (
                    <Link href={x.href} className="text-ink hover:text-accent">
                      {x.title}
                    </Link>
                  ) : (
                    <span className="text-ink">{x.title}</span>
                  )}
                </li>
              ))}
            </PanelList>
          )}
        </div>
      </div>

      <div className="mt-8">
        <h4 className="text-muted mb-3 text-xs font-medium tracking-[0.18em] uppercase">
          Photographs
        </h4>
        {p.frames.length > 0 ? (
          // One row that scrolls sideways under the thumb, at every width: seven
          // aerospace frames wrapped into four rows on a phone.
          <ul
            data-arc-photos=""
            className="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-2"
          >
            {p.frames.map((f) => (
              <li key={f.file} className="w-44 shrink-0 snap-start sm:w-52">
                <figure>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={asset(f.file)}
                    alt={f.alt}
                    loading="lazy"
                    className={`aspect-4/3 w-full rounded-md object-cover ${FOCUS[f.focus ?? 'top']}`}
                  />
                  <figcaption className="mt-2 text-xs">
                    <Link href={f.href} className="text-ink hover:text-accent">
                      <span className="tabular text-muted">{f.year}</span> · {f.caption}
                    </Link>
                    {f.credit && (
                      <p className="text-muted mt-0.5 text-[11px] leading-snug">
                        {creditSource(f.credit)}
                      </p>
                    )}
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted text-sm">
            No photograph of my own work from this era is on the site yet.
          </p>
        )}
      </div>
    </article>
  );
}

function PanelList({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="text-muted mb-2 text-xs font-medium tracking-[0.18em] uppercase">{title}</h4>
      <ul className="space-y-2 text-sm">{children}</ul>
    </div>
  );
}
