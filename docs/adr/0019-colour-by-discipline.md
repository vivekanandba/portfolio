# ADR-0019 — Colour means discipline, shade means industry

**Status:** Accepted
**Date:** 2026-11-28 **Shipped in:** #119

## Context

Until now the site had one accent and two quiet hues. `src/lib/domain.ts` mapped three of the six
domains to a colour — aerospace amber, healthcare robotics teal, AI-native the accent blue — and
left rail, the venture and community work neutral, on the reasoning that "three hues mark the
three-domain technical arc". The schema said colours never come from track labels.

On 2026-11-28 Vivek reviewed plan four and changed the picture the colours draw. His words: "We
have a mechanical, an electronics, and a programming… arcs… some subset of these arcs can be in
some slightly different colors." The career is three disciplines, not three industries;
the industries are chapters inside a discipline. He then confirmed the drawing shown to him, that
the electronics lane runs to today, and that a project takes the discipline of its industry. He had
already agreed that the domain colours may leave the arc, which ends the one-accent rule and is why
this is a decision record and not a revision row.

Two things made the old map wrong for that picture. Rail was drawn neutral although it is
mechanical work, so the mechanical years looked like two unrelated things. And the venture, the
only electronics on the page, was grey: the discipline he names second had no colour at all.

## Decision

Hue carries the discipline. Shade carries the industry inside it.

| Discipline  | Hue   | Industries, main shade then second  |
| ----------- | ----- | ----------------------------------- |
| Mechanical  | amber | aerospace, then rail                |
| Electronics | teal  | the repair venture                  |
| Programming | blue  | AI-native, then healthcare robotics |

Community work belongs to no discipline and stays neutral.

One table in `src/lib/domain.ts` says which discipline a domain belongs to. A role states its
discipline in `track`, and a test fails the build if a role's `track` and its domain's discipline
disagree, so the two can never drift into two answers. Projects carry only a domain and take their
discipline from the table: a slip ring is mechanical because it is aerospace work, whatever is
inside it.

The tokens are `mech` and `elec` for text, with programming text on the existing `accent`, and five
fills, `era-aero`, `era-rail`, `era-elec`, `era-health` and `era-ai`, each defined for both colour
schemes. The palette was checked with a colour-vision validator on both paper colours, every pair
against every other, before any of it was written here.

## Consequences

Teal changes meaning. It was healthcare robotics; it is now electronics, and healthcare robotics
becomes a second shade of blue. Every dot, rule and label that reads `domainColor()` changes with
it in one commit, because one map is read everywhere: the strip of photographs, Turning Points, the
journey, the project index and the organisation diagram. Rail and the venture stop being grey.

A second shade is close to its surface on purpose, near or below 3:1, so it is a fill and never a
text colour or a ring; a ring takes the discipline's text colour. The shade is not relied on to say
which industry: on the arc every shade has its industry's name written above it, and everywhere else
— the photographs' rules, the Turning Points dots, the journey's markers — the mark sits beside a
title that names the work, and what the mark carries is the discipline, by hue (SPEC-0006 R14).
Text takes one of three tokens, which `tests/contract/tokens.test.ts` holds at 4.5:1 on paper in
both schemes. _Amended in review of #119, before merge: the first draft said a second shade was
never the only thing telling two industries apart anywhere, which the strip and Turning Points did
not meet, and drew the journey's rings in the second shade, which put rail at 2.15:1._

The old sentence in the schema, that colours never derive from track labels, is retired: they
still derive from `domain`, and `track` is now checked against it instead of being ignored.
`Entrepreneurial` leaves the `track` enum for `Electronics`. The venture's domain stays
`entrepreneurial`, which is what it is as a chapter; its discipline is what was done there.

Drawn to time, electronics is the longest lane. It is drawn thin and says "alongside", and it is
not shortened, because no handover month is recorded and none may be inferred.

## Alternatives rejected

- **Keep three industry hues and add a fourth for the venture.** It answers "which employer era"
  four ways and still cannot say that rail and aerospace are the same craft. He asked for three.
- **One hue per industry, six in all.** Six hues at dot size cannot be told apart by a reader with
  a colour-vision deficiency, and the page would stop having a quiet palette at all.
- **Colour from `track` alone.** Projects have no track, so every project page and index row would
  need a second authored field that could disagree with its domain. A table plus a test is one
  fact stated once.
- **Electronics as an overarching colour above the others.** Shown in the first mock-up; he read it
  as electronics outranking aerospace, which is not the story. Three lanes on one axis are equal.
