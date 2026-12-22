# Resume sources

The master resume is the **fact source** (SPEC §2). I keep it privately, because it holds personal
contact details.

**No resume is published.** The site served v15 (sha256
`bc95804134abffae3ed4c18a3f39f202f3867eac7b3c20583fd7ef1cbfdb5327`) until 2026-12-22. I withdrew it
because it states three figures no record supports, which the site had already retired (SPEC-0010
R13).

## Publishing a corrected one

1. Read it against `tests/contract/retired-claims.test.ts` and the table below. No test reads inside
   a PDF, so this step is a person's.
2. Add the file to `public/`, and write its sha256 here.
3. Name the file in `src/content/profile.ts` as `resumeFile`. Every link returns with it.
4. Update the resume test in `tests/e2e/smoke.spec.ts` and the pixel baselines.

## Known discrepancies (recorded, not silently reconciled — CON-DATA-003)

I decided this on 2026-09-13; the site follows the decision, and the records below are still mine to
update:

| Record                                               | Says                                                                                                           | Decision / site                                                                                                                            |
| ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| LinkedIn Positions                                   | Legend Technologies Jan 2013 – Jan 2018; Tech Mahindra from Jan 2018                                           | **Adopted.**                                                                                                                               |
| LinkedIn Projects                                    | PSLV nose-cone tooling Jun 2017 – Jan 2019; Singapore Metro from Jan 2019                                      | Conflicts — mine to correct on LinkedIn.                                                                                                   |
| Served resume v15 (previously mirrored by the site)  | Legend to Jan 2019; Tech Mahindra Jan 2019 – Jan 2021                                                          | Site corrected to Jan 2018; mine to re-export with the corrected dates. Wording of v15 could not be text-extracted locally — unverified.   |
| Master resume v2                                     | Legend "Senior Lead Engineer, Jan 2013 – Nov 2016"                                                             | Stale title and end date — mine to fix. The site uses the LinkedIn title progression (Engineer → Senior Engineer → Lead Project Engineer). |
| ENTI corporate deck (v1.4, 2016 or later), org chart | "Vivekanand B (Technical Manager)"                                                                             | Cited on the site as the ENTI title.                                                                                                       |
| BMP-II turret study                                  | Master resume: 3,000 drawing sheets; ENTI deck v1.4: 2,000                                                     | I keep 3,000; the deck figure stays in the transcript as the earlier estimate.                                                             |
| BMP-II turret duration                               | Master resume and ENTI deck: 4 months; my note of 2026-09-14: 3 months; LinkedIn Projects: Nov 2014 – Mar 2015 | Not reconciled. The project page keeps 4 months (the written record); the Writing post states all three.                                   |
