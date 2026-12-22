# SPEC-0006 — The story sections

**Status:** Active **Since:** 2026-09-20 **Shipped in:** #71
**Covers:** Hero · Fifteen years in pictures · Turning Points · The Arc · AI-Native Practice · Skills
**Routes:** `/`

## What

The five sections that make the argument before any project is named: who this is, why the pivots
were deliberate, what connects them, how the work is done now, and how broad it is.

They are one spec because they share one constraint. **Every claim in them is derived from content
data, never written into a component.** A number in JSX cannot be checked against a source and
quietly becomes untrue; a number computed from the same records the project pages use cannot
disagree with them.

## Rules

- **R1.** Hero states identity and role, and carries story-proofs — each a claim with a number that
  comes from the project records (ADR-0003).
- **R2.** The breadth line is computed from the records, not typed. It cannot contradict the pages
  it summarises.
- **R3.** Turning Points are four to six pivots, each as Saw / Bet / Cost / Proved, coloured by era
  and linking that era's projects (ADR-0011).
- **R4.** The Arc's five beats, ordered, each naming its domain, are the opening text of the
  panels in R15, not a second copy beside them: each beat appears exactly once, in the first panel
  of its industry, and a beat whose industry has no panel fails the build. They use the shared colour
  map (R14) so an era looks the same everywhere.
- **R5.** AI-Native Practice states method steps with proof metrics that match the resume record
  (ADR-0008: a claim on the site must be checkable against a source).
- **R6.** Skills show two groups, with the rest behind progressive disclosure (ADR-0004).
- **R7.** No section states a number, a count or a date that is not derived from `src/content`.
- **R8.** The Arc section opens with the fifteen years drawn as one lane per discipline on one time
  axis, in the order each discipline began. A lane's bars are the roles of that discipline; an
  industry inside it is a shade of the discipline's hue (R14) with its name written above the bar
  where it begins; a discipline only ever run alongside full-time work is a thinner bar, says
  "alongside", and writes the venture's name above its bar instead. Each lane states the years it spans and about how many they come to. Beneath the lanes
  run the start year at the left edge, five-year ticks and "now" at the right. Beside each industry's name stands its
  mark (R17). Nothing else goes on it — no project dots, no turning-point markers. Its job is what the beats cannot state: how long,
  that the full-time work is unbroken, that it is three disciplines and not one career relabelled,
  and that one of them ran alongside the other two. No label on it is ever cut short: an industry has
  a short name for narrow screens, and an end-to-end test measures every label at phone, tablet and
  desktop widths.
- **R9.** The strip is computed from `roles`, never drawn by hand. `period` keeps the one shape it
  already has — `Mon YYYY – Mon YYYY` or `Mon YYYY – Present`, with an en dash — enforced by the
  schema and parsed by `src/lib/arc.ts`; a period that does not parse fails the build, because a
  silently dropped bar is an invisible lie and a red build is a visible one. Consecutive primary
  roles may overlap by at most `HANDOVER_TOLERANCE_MONTHS` (three): within it the earlier bar yields
  to the later one at the later one's start; beyond it the build fails, so a real overlap becomes a
  decision rather than a drawing. A gap between primary roles is recorded and read out, and "no gap"
  is said only when the computed list of gaps is empty. A lane is the roles that share a `track`,
  and a role's `track` must be the discipline its `domain` belongs to (R14), so the lanes and the
  colours cannot disagree. A discipline that holds both a full-time role and a venture alongside, or
  two ventures at once, fails the build for the same reason a real overlap does.
- **R10.** The strip draws itself once, left to right, when its section reveals — a clip wipe over
  every lane together, riding the class `Reveal` already stamps, so the bars appear in time order with no
  new client JavaScript. With JavaScript off nothing is clipped; under reduced motion and in print
  the strip is complete and still.
- **R11.** The strip is read at year resolution. Its right edge is the end of the build year and a
  role marked Present runs to it, so the picture is stable for a calendar year and its pixel baseline
  is regenerated each January by decision rather than by drift. The exact months are in the
  accessible description, computed from the same model, and the era labels are the visible
  alternative — there is no third enumeration of the roles for screen readers, who already hear them
  in Turning Points above and the Timeline below.
- **R12.** The first thing after the hero is pictures: a full-bleed band of six to twelve photographs
  across the arc — aerospace first, the rare half, then the arc onward, in the order listed — each a link to its project page with a year, a short
  caption and — for anything not mine — its visible credit. Every frame must already appear, with
  its alt text and credit, in the gallery or project image of the case study it links to: the strip
  shows only what has been screened and credited once already (ADR-0007), and a frame that cannot
  be found there fails the build. Nothing on it moves except the hover the project cards have; on a
  phone it scrolls sideways under the thumb with native snapping and no JavaScript. A frame may carry
  a **locator**: a second, openly licensed photograph of the vehicle or machine the artefact serves —
  the rocket beside its integration fixture — side by side in the frame, never over it, resolved from the same gallery and so
  screened and credited the same way, author and licence named.
- **R13.** A turning point is read summary first. Its year, its title, what it proved and the links
  to its projects are always on the page; what I saw, what I bet and what it cost fold behind one
  disclosure per record (SPEC-0011 R16), closed when the page loads. The words are the record's own
  and all four fields stay in the served HTML, so a search engine, a reader without JavaScript and
  in-page search still reach them. Each record carries the id `tp-<year>`, so a link can open it,
  and the section offers one control that opens or closes all of them. Folded, the section is held
  to a height budget on a phone by an end-to-end test, so the saving cannot quietly be given back.
- **R14.** Colour means discipline and shade means industry (ADR-0019). Mechanical is amber,
  electronics teal, programming blue; an industry inside a discipline is a shade of its hue —
  aerospace and rail, AI-native and healthcare robotics — and community work, which belongs to no
  discipline, stays neutral. One table in `src/lib/domain.ts` assigns each domain its discipline and
  every dot, rule and label on the site reads the one map, so an era looks the same wherever it
  appears. A second shade is a fill, never a text colour or a ring (a ring takes the discipline's
  text colour), and it is not relied on to say which industry: on the arc its name is written above
  it, and elsewhere the mark sits beside a title that names the work. The three text colours hold
  4.5:1 on paper in both schemes.
- **R15.** Each industry on the arc opens a panel. Its label and its bars together are one button
  that says which era it opens and whether it is open; one panel is open at a time and pressing the open one leaves it open, the
  first in time opens on load, a link to `#arc-<industry>` opens that one, and the left and right arrow keys
  move between the eras in time order. A panel holds what the site already holds about that era,
  derived and never written for it: its beat (R4), its roles with their periods, its turning points
  linked to their records, its projects linked to their pages, and its photographs from the strip
  with the credits the strip shows. An era with no photograph of my own work says so rather than
  borrowing one. The panel appears with an opacity change of no more than 300ms, and at once under
  reduced motion. With JavaScript off no button is drawn and every panel is shown, stacked in time
  order; in print likewise. The buttons are the only thing the panels add to the strip (R8).
  Community work belongs to no lane and has no panel; its projects stay in the index and its
  turning point in Turning Points.
- **R16.** Every headline number in the hero opens its receipt: what it counts, where it happened,
  and where to check it. A receipt is a reference into records the site already holds, never text
  written for it: what it counts is the cited project's own metric, document or patent reference;
  where is that project's page, or the credentials section for the patent; the source is the
  document or registry entry that record already cites. Where no public record is held, the receipt
  says so in those words rather than pointing at something weaker; where a source covers only some of
  the figures, the receipt names the ones that are my own estimate, and the numbers in that state
  are pinned by a contract test, so one moving in or out is read in a diff. The number must appear
  in what the receipt cites. The receipts are native disclosures and work without JavaScript; on
  paper they stay closed, and every source is on the page each names. The summary beneath links its
  years to the journey and its project count to the index.
- **R17.** The site has eight line marks of its own: one for each of the six industries, one for a
  receipt and one for photographs. Each is a single 1.6px line on a 20-unit grid. A mark always sits
  beside a written name and is hidden from assistive tech, so it never carries meaning alone, and an
  industry's mark takes its discipline's text colour (R14). They stand on the arc's labels, the
  panels' headings, the project cards and the era chapters, and nowhere else without a rule. There
  is no emoji. A project card wears its industry: the shade as a rule along its top edge, the name
  and the numbers in the discipline's colour.

## Verification

```sh
npx vitest run tests/unit/turning-points.test.tsx tests/unit/sections.test.tsx
npx vitest run tests/unit/fold.test.tsx          # R13, what folds and what never does
npx playwright test tests/e2e/fold.spec.ts        # R13 in a browser: closed on load, the height budget, no JavaScript, print
npx vitest run tests/contract/content.test.ts     # R7, the derivation rules
npx vitest run tests/unit/arc.test.ts tests/contract/arc.test.ts   # R9, the model, the lanes and today's roles; R10 on paper
npx vitest run tests/unit/strip.test.tsx tests/unit/strip-lib.test.ts tests/contract/strip.test.ts   # R12
npx playwright test tests/e2e/hydration.spec.ts --project=desktop   # R10, the wipe: clipped before, drawn after
npx playwright test tests/e2e/arc.spec.ts         # R8, no label cut short at 360, 412, 768, 1024 and 1280; R15 in a browser
npx vitest run tests/unit/arc-panels.test.ts tests/unit/arc-control.test.tsx tests/contract/arc-panels.test.ts   # R4 and R15, what each panel holds and how it opens
npx vitest run tests/unit/receipts.test.ts tests/contract/receipts.test.ts   # R16, every hero number's receipt resolves, and which have no public record
npx vitest run tests/unit/domain.test.ts tests/contract/tokens.test.ts   # R14, the map and the contrast of its text colours
npm run test:visual                               # the hero, Turning Points and arc baselines
npm run verify:infra                              # R8 on the live site: the strip and its computed description
```

## Not doing

- **Animating the arc.** ADR-0012 rejected decorative motion while the site was still earning
  credibility. Plan two revisits it on the grounds that motion which _carries_ information —
  fifteen years and five domain switches — satisfies that test rather than waiving it.

  _Revisited 2026-10-02: the strip in R8 draws itself once, in time order (R10). ADR-0012's test was
  that motion must be information, not decoration; a wipe that reveals fifteen years left to right
  is the information. The decision is amended in the ADR, not edited away here._

- **Drawing the projects or the turning points on the strip.** Twenty-nine dots, seven of them in
  fourteen months, is one dot every five pixels at phone width; and the turning points are directly
  above. The strip says four things and refuses the rest.
- **Authored date fields beside `period`.** `start: '2024-11'` next to `period: 'Nov 2024 – Present'`
  is two copies of one fact with nothing stopping them disagreeing. The period is parsed instead.
- **A skills proficiency rating.** Self-assessed levels are not checkable, and ADR-0008 applies.

## Revisions

| Date       | Change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Covered by                                                                                                                                                                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-12-22 | R17 added, plan four's last move: eight line marks, and the discipline colours on project cards (R14, ADR-0019). Vivek saw the marks on a sheet of their own first and approved all eight. The arc's label dots became marks; the bar beneath each still carries the shade.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `tests/unit/icon.test.tsx`, `tests/unit/sections.test.tsx`, `tests/e2e/arc.spec.ts`                                                                                                                                                              |
| 2026-12-22 | R16: the Gadjoy number has a source. The receipt links the shop's Google listing, which carries the rating and the reviews, and says beside it that 15,000+ is my own estimate, as gadjoy.in does. The review count was 516 and is 549 on gadjoy.in, whose reviews link to that listing, so it is corrected everywhere. Only 430k/day has no public record now. The Turning Points wording review (ADR-0011) is closed: approved as it stands.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `tests/unit/receipts.test.ts`, `tests/contract/receipts.test.ts`, `tests/unit/sections.test.tsx`                                                                                                                                                 |
| 2026-11-28 | R16 added (plan four, move 3): receipts. The page closes by saying everything on the site is checkable; until now one of the four hero numbers linked to anything. Each now opens what it counts, where, and its source, resolved from records the repo already holds — a project's metric, a document it cites, a patent by its reference — so no receipt carries words written for it. Two numbers have no public record in the repo, 430k requests a day and 15,000+ repairs with 4.7★ across 516 reviews; their receipts say so, the contract test pins them, and closing them waits on sources from Vivek, never from memory (CON-DATA-006). Tests were written first and were red.                                                                                                                                                                                                                                                                                                                                                                                                                            | `tests/unit/receipts.test.ts`, `tests/contract/receipts.test.ts`, `tests/unit/sections.test.tsx`, `tests/e2e/receipts.spec.ts`, `tests/e2e/visual.spec.ts`                                                                                       |
| 2026-11-28 | R15 added and R4 reworded (plan four, move 2b). The arc becomes the control: each industry opens a panel of what the site already holds about it, and the five beat columns beneath the strip become the panels' opening text, once each, so nothing is said twice. A disclosure button per era rather than a tab list, because the eras sit in three lanes and a tab list needs its tabs as children. Rail has no beat of its own and no photograph of my own work; its panel says the second and shows no borrowed text for the first. Tests were written first and were red.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `tests/unit/arc-panels.test.ts`, `tests/unit/arc-control.test.tsx`, `tests/contract/arc-panels.test.ts`, `tests/unit/sections.test.tsx`, `tests/e2e/arc.spec.ts`, `tests/e2e/visual.spec.ts`                                                     |
| 2026-11-28 | R8 and R9 rewritten, R4 and R10 reworded, R14 added (plan four, move 2a; ADR-0019). On 2026-11-28 Vivek changed the picture: three disciplines, mechanical, electronics and programming, with the industries inside each as shades. Shown the drawing, he confirmed it, confirmed that the electronics lane runs to today, and that a project takes the discipline of its industry. The one strip becomes three lanes in HTML, so labels are text that wraps and scales; `track` loses `Entrepreneurial` for `Electronics` and is checked against the domain's discipline; teal moves from healthcare robotics to electronics and rail and the venture stop being grey. No handover month is drawn for the venture because none is recorded. The bars are now backgrounds, which browsers leave off paper, so the print block keeps them (R10), checked in a printed PDF. The lane years are computed, and the mechanical lane reads 2011 to 2020 where the sketch he saw said 2021: the rail role ran to January 2021 but yields to the next one at November 2020 under R9. Tests were written first and were red. | `tests/unit/arc.test.ts`, `tests/unit/arc-component.test.tsx`, `tests/unit/domain.test.ts`, `tests/contract/arc.test.ts`, `tests/contract/content.test.ts`, `tests/contract/tokens.test.ts`, `tests/e2e/arc.spec.ts`, `tests/e2e/visual.spec.ts` |
| 2026-11-28 | R13 added (plan four, move 1): Turning Points fold. Measured on the live site on 2026-11-27 the section was 4,171px on a 412px phone, a fifth of a page 23 screens long. On 2026-10-10 Vivek decided Turning Points stays as it is; on 2026-11-28, shown the folded mock-up, he agreed it may fold — the year, the title and the proved line stay, Saw, Bet and Cost open on a tap, and one control opens all. ADR-0011 said the section is "not disclosed away" and carries a dated amendment. Tests were written first and were red.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | `tests/unit/fold.test.tsx`, `tests/unit/turning-points.test.tsx`, `tests/e2e/fold.spec.ts`, `tests/e2e/visual.spec.ts`                                                                                                                           |
| 2026-10-16 | R12: aircraft join the aerospace run on Vivek's review — the LCA-Navy position light beside a naval Tejas on its ski-jump (Indian Navy, GODL-India) and the CFM56 maintenance adapter beside the engine under an A320 wing (CC BY 4.0) — and Stop Hunger's coverage gauges join the arc. Twelve frames, four across at `lg`. Locomotives could not join: the rail work has no artefact photograph of his own in the repo, and a frame must be his work; the rail page gains a locator of a WAG-12B instead.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | `tests/contract/strip.test.ts`, `source/commons/README.md`                                                                                                                                                                                       |
| 2026-10-13 | R12: the strip opens with the PSLV strap-on nose cones beside a PSLV on the pad (ISRO, GODL-India), on Vivek's review — "those are the best ones"; the fixture follows. Nine frames.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | `tests/contract/strip.test.ts`, `source/commons/README.md`                                                                                                                                                                                       |
| 2026-10-10 | R12 revised on Vivek's third review: aerospace frames first, by decision rather than by date (the order is the listed order, test-enforced); the locator sits beside the artefact as a collage, not over it; the Gadjoy bench photograph returns in place of the repaired tablet.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `tests/contract/strip.test.ts`, `tests/unit/strip-lib.test.ts`                                                                                                                                                                                   |
| 2026-10-10 | R12 gains the locator inset, on Vivek's review: "without the context, people are not going to understand it." Four frames now carry a second photograph of what the artefact serves — LVM3 with its S200 boosters, a BMP-2, an Arjun tank, a PW1100G on an A320neo — from Wikimedia Commons under CC BY-SA 4.0 or GODL-India, author and licence in the credit; frames with crews or crowds were rejected (ADR-0007).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `tests/contract/strip.test.ts`, `tests/unit/strip-lib.test.ts`, `source/commons/README.md`                                                                                                                                                       |
| 2026-10-10 | R12's frames re-chosen the same day, on Vivek's review ("not very convincing… doesn't cut it"): the room-and-rig frames (hangar, test rig, bench) gave way to the artefacts — a 37-channel slip ring, the S200 fixture, a live engine test cell, a repaired tablet, the NovaGuide system — every one his own work, test-enforced against the gallery's `Role:` tags; the Sanas frame gains a `focus` so the crop is the phone, never a model's face (ADR-0007).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `tests/contract/strip.test.ts`, `tests/unit/strip.test.tsx`                                                                                                                                                                                      |
| 2026-10-10 | R12 added (plan three, PR-B): the photo strip between the hero and Turning Points. Vivek's review of plan two: "still the delight is very, very constrained… bland"; the audit found six pieces of media on the whole landing page, none above the fold, while the repo holds 108 screened images. Frames resolve their alt and credit from the case study they link to, so the strip can show nothing unscreened. The resolver's refusal of an unscreened file is pinned on invented content; the component tests were written with the component, not before it (CON-PROC-005, stated rather than back-dated).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | `tests/contract/strip.test.ts`, `tests/unit/strip.test.tsx`, `tests/e2e/visual.spec.ts`                                                                                                                                                          |
| 2026-10-02 | R8–R11 added: the fifteen years drawn at the top of The Arc, computed from `roles` by `src/lib/arc.ts`, with a named handover tolerance, a build that fails on an unparseable period or a real overlap, a once-only wipe that rides the existing reveal, and a year-resolution right edge so the new pixel baseline holds for a calendar year. The Hero's hand-written timeline list — six years and six labels in JSX, which R7 forbade from the day it was written — is removed; the arc carries it. Tests were written first and were red.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | `tests/unit/arc.test.ts`, `tests/contract/arc.test.ts`, `tests/unit/sections.test.tsx`, `tests/e2e/visual.spec.ts`                                                                                                                               |
| 2026-09-20 | Written with R1–R7, cataloguing the derivation rules these five sections already follow.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `tests/unit/sections.test.tsx`                                                                                                                                                                                                                   |
