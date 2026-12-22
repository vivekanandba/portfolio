# SPEC-0005 — Landing composition

**Status:** Active **Since:** 2026-09-20 **Shipped in:** #71
**Covers:** —
**Routes:** `/`

## What

The order of the landing page and the navigation that moves through it. Not what each section says —
that is SPEC-0006 and SPEC-0010 — but the arrangement, the landmarks and the anchors.

The order is the argument. SPEC §3 calls it "the narrative": identity, then why the pivots were
deliberate, then the throughline, then proof, then method, then breadth, then third-party
credibility, then the journey, then what is current, then writing, then credentials, then contact.
Reordering it changes what the page claims, which is why the order is asserted rather than assumed.

## Rules

- **R1.** Sections render in the declared order. `tests/unit/landing-composition.test.tsx` holds the
  list and fails on any change to it, so a reorder is a decision rather than an accident.
- **R2.** There is exactly one `main` landmark and exactly one `h1`.
- **R3.** Contact is a `footer` outside `main`, because it is site furniture rather than page
  content.
- **R4.** Every navigation link resolves to an element the page actually renders. The nav keeps its
  own list, and nothing else connected the two.
- **R5.** The nav marks the section in view, and marks Contact at the bottom of the page, which is
  too short to reach the observer band. Leaving the bottom clears that mark, so scrolling back up never shows Contact highlighted
  over the hero; the section that comes into the band takes over.
- **R6.** Accessibility is asserted against the real page, by rendering it, never against a copy of
  its composition.
- **R7.** The link row appears only where it fits. Eight links, the theme toggle and the Resume
  button (when a resume is published) need about 890px beside the owner's full name, so the row shows from the large breakpoint
  and the menu button serves everything narrower. The bar never overflows its viewport and never
  wraps the name, at any width. Its height is its own, not its tallest button's, so a button
  coming or going never moves the page under it.
- **R8.** Below the large breakpoint a rail of the same eight links runs under the bar and sticks
  with it: one row that scrolls sideways under the thumb, so every section is one tap away without
  opening the menu. It marks the section in view with the same spy as R5, and keeps that link in
  sight inside the rail without moving the page. Anchor jumps clear the taller bar: below the large
  breakpoint the page's scroll padding grows by the rail's height. The menu stays, for search. The
  rail belongs to the header and leaves the page with it on paper.

## Verification

```sh
npx vitest run tests/unit/landing-composition.test.tsx tests/unit/nav.test.tsx
npx vitest run tests/a11y/pages.test.tsx
npm run test:visual    # the nav, hero and Turning Points baselines
npx playwright test tests/e2e/nav.spec.ts --project=desktop   # R7, the bar at eight widths; R8, the rail on a phone
```

R6 is the rule with an incident behind it. The accessibility suite used to hand-copy the section list
out of `app/page.tsx` with a comment asking whoever edited one to remember the other, and it had
drifted: `Contact` was being tested inside `main` while the page shipped it outside.

## Not doing

- **A configurable or data-driven section order.** The order is an argument, not a setting.
- **Deep-linking state beyond anchors.** No query parameters, no history entries for disclosure.

## Revisions

| Date       | Change                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Covered by                                         |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| 2026-12-22 | R7: the bar keeps a fixed minimum height. Withdrawing the Resume button (SPEC-0010 R14) made the bar 12px shorter, and anchor jumps landed further below it than R8 allows.                                                                                                                                                                                                                                                                                                       | `tests/e2e/nav.spec.ts`                            |
| 2026-11-28 | R8 added (plan four, move 4): a section rail for the thumb. On a 412px phone the page is about 18,000px tall, and the only way to a section was the menu: two taps and a list that covers the page. The rail reuses the bar's links and spy. The pixel baselines are taken at 1280, where the rail is hidden, so none changes; the phone is measured by end-to-end tests instead. Tests were written first and were red.                                                          | `tests/unit/nav.test.tsx`, `tests/e2e/nav.spec.ts` |
| 2026-10-02 | R5 extended: the bottom-of-page Contact mark is cleared on leaving the bottom. Found when the nav pixel baseline began capturing Contact highlighted at the top of the page after a scroll to the bottom and back (#83).                                                                                                                                                                                                                                                          | `tests/unit/nav.test.tsx`                          |
| 2026-09-26 | R7 added. Measured while checking where the owner's full name fits: from 640 to about 1000px the link row appeared at the small breakpoint, wrapped the name onto two lines and pushed the Resume button past the edge of the viewport. Nothing measured there — the pixel baseline is 1280 wide and the mobile project is 412. The row now shows from the large breakpoint, and an end-to-end sweep asserts the bar fits at eight widths on the landing page and a project page. | `tests/e2e/nav.spec.ts`, `tests/unit/nav.test.tsx` |
| 2026-09-20 | Written with R1–R6 after the drift between the page and its accessibility mirror was found and removed.                                                                                                                                                                                                                                                                                                                                                                           | `tests/unit/landing-composition.test.tsx`          |
