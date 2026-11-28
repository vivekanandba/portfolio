import { roles as allRoles } from '@/content';
import type { Role } from '@/content/schema';
import { aboutYears, arcModel, arcSentence, yearOf } from '@/lib/arc';
import { disciplineColor, domainColor, domainLabel, domainShortLabel } from '@/lib/domain';

type ArcProps = { roles?: readonly Role[]; now?: Date };

/** Tick years are written only where they cannot collide with the edge labels. */
const LABELLED = { from: 0.08, to: 0.9 };

/**
 * The fifteen years drawn (SPEC-0006 R8–R11): one lane per discipline on one
 * time axis, computed from `roles`; an industry inside a lane is a shade of its
 * discipline (R14), named above the bar where it begins. HTML rather than SVG,
 * so every label is text that wraps, scales and is measured by
 * tests/e2e/arc.spec.ts. Server-rendered. The only motion is the `.arc-draw`
 * clip wipe in globals.css, keyed to the reveal the section already has.
 */
export function Arc({ roles = allRoles, now }: ArcProps) {
  const model = arcModel(roles, now);
  const sentence = arcSentence(model, domainLabel);
  const pct = (fraction: number) => `${(fraction * 100).toFixed(3)}%`;
  const thin = model.lanes.some((l) => l.alongside);
  const shades = model.lanes.some((l) => l.eras.length > 1);
  return (
    <div className="mb-12">
      {/* One image: the lanes below are its picture, the description its words.
          Everything inside is presentational to assistive tech. */}
      <div className="arc-draw space-y-4" role="img" aria-labelledby="arc-title arc-desc">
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
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 md:block">
                <p className="text-ink flex items-center gap-2 text-xs font-semibold tracking-[0.14em] uppercase">
                  <span
                    aria-hidden="true"
                    className={`inline-block h-[9px] w-[9px] rounded-[2px] ${disciplineColor(lane.track).bg}`}
                  />
                  {lane.track}
                </p>
                <p className="tabular text-muted text-xs md:mt-0.5">
                  <span className="md:block">{`${yearOf(lane.from)} → ${
                    lane.present ? 'now' : yearOf(lane.to - 1)
                  }`}</span>
                  <span aria-hidden="true" className="md:hidden">
                    {' · '}
                  </span>
                  <span>{aboutYears(lane.months)}</span>
                  {/* From md the column is narrow: "alongside" takes its own line. */}
                  {lane.alongside && (
                    <>
                      <span aria-hidden="true" className="md:hidden">
                        {' · '}
                      </span>
                      <span className="md:block">alongside</span>
                    </>
                  )}
                </p>
              </div>

              <div data-arc-track="">
                <div className="relative h-4">
                  {lane.eras.map((era) => (
                    <span
                      key={`${era.domain}-${era.x}`}
                      data-arc-era={era.domain}
                      style={{ left: pct(era.x), width: pct(era.w) }}
                      className="text-muted absolute top-0 block overflow-hidden pr-1 text-[11px] leading-4 font-semibold tracking-[0.12em] text-ellipsis whitespace-nowrap uppercase"
                    >
                      <span
                        aria-hidden="true"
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
                <div className={`relative mt-1 ${lane.alongside ? 'h-1.5' : 'h-4'}`}>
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
        </p>
      </div>
    </div>
  );
}
