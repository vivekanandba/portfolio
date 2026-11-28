import { test, expect } from '@playwright/test';

/**
 * Pixel baselines: the check nobody had, because every screenshot of this site
 * was taken by a script written that day and thrown away (SPEC-0003).
 *
 * **Regions, not whole pages, and deliberately.** A full-page baseline of the
 * archive is sixty-eight thousand pixels tall, and one added entry rewrites all
 * of it — a diff nobody can read, failing for a reason nobody cares about. What
 * these pin is the *chrome and the typography*: the nav, the hero, a page
 * header, the palette. Those are where a CSS regression actually shows, and
 * they do not move when content is added.
 *
 * These run only in the `visual` project, inside the Playwright container, so
 * the fonts are the same ones the committed baselines were made with.
 */

/** Reveal holds sections at opacity 0 until the observer fires. */
async function settle(page: import('@playwright/test').Page) {
  // Two named steps, so a stall says which one stalled. On 2026-11-28 one
  // capture in about 126 spent 30s inside this function and timed out; the
  // phases normally take about 5ms and 2s, and 60 repeats did not reproduce it.
  await test.step('web fonts loaded', () =>
    // Web fonts change line boxes and so the page's height; a shot taken before
    // they load caught the 404 at bare viewport height (SPEC-0003 R9).
    page.evaluate(() => document.fonts.ready.then(() => undefined)));
  await test.step('page walked for lazy content', () =>
    page.evaluate(async () => {
      const step = Math.round(window.innerHeight * 0.7);
      for (let y = 0; y < document.body.scrollHeight; y += step) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 50));
      }
      window.scrollTo(0, 0);
      await new Promise((r) => setTimeout(r, 100));
    }));
}

const SURFACES = [
  { name: 'nav', path: '', selector: 'header' },
  { name: 'landing-hero', path: '', selector: '#top' },
  { name: 'strip', path: '', selector: '#strip' },
  { name: 'turning-points', path: '', selector: '#turning-points' },
  { name: 'arc', path: '', selector: '#about' },
  { name: 'project-header', path: 'work/aircare/', selector: 'main > * >> nth=0' },
  { name: 'post-header', path: 'writing/bid-to-handover/', selector: 'article' },
  { name: 'quote', path: '', selector: '#pull-quote' },
  { name: 'footer', path: '', selector: '#contact' },
] as const;

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`${scheme} theme`, () => {
    test.use({ colorScheme: scheme, reducedMotion: 'reduce' });

    for (const surface of SURFACES) {
      test(`${surface.name}`, async ({ page }) => {
        // Before navigation: an effect that reads prefers-reduced-motion at mount
        // (the metric count-up) must see it, or it arms and the baseline records a
        // number mid-count — it did: ~1,297× for ~1,300× (2026-10-02).
        await page.emulateMedia({ reducedMotion: 'reduce' });
        const response = await page.goto(surface.path, { waitUntil: 'networkidle' });
        // A 404 renders too, and would happily produce a stable baseline of
        // nothing. Prove the page is real first.
        expect(response?.status(), `${surface.path || '/'} should be served`).toBe(200);
        // Deterministic by construction, not by timing (CON-VER-008). The
        // reveals hold every section at opacity 0 until an observer fires, and
        // whether it fired before the pixels were read was a race the baselines
        // won by luck — one extra inline script in the shell lost it, blanking
        // one section on one page in every run. So: wait for hydration (the
        // route announcer is client-only); reduced motion is emulated before
        // navigation (above), under which the stylesheet shows every reveal, stills the arc and skips the
        // count-ups regardless of any observer. (`reducedMotion` in `test.use`
        // did not reach matchMedia here; the explicit call does.)
        await page.locator('next-route-announcer').waitFor({ state: 'attached' });
        // The nav has no lazy content, and scrolling would leave the scroll spy
        // in whatever state the last observer callback produced — a race the
        // baseline must not record. Everything else still needs the scroll:
        // lazy images load only when scrolled near.
        if (surface.name !== 'nav') await settle(page);

        // The nav is sticky, so scrolling a section into view lays the nav
        // across the top of it. Left in, every section baseline fails whenever
        // the nav changes — renaming the site owner failed turning-points, a
        // section that does not contain the name. The nav has its own baseline;
        // the others hide it so they fail only for their own reasons.
        // "Last updated <month>" is the build date, so the footer baseline expired
        // on the 1st of every month (September → October broke every PR). A mask
        // was not enough: it follows the span's width, and November is 14px wider
        // than October, so the baseline expired again. Pin the text instead — a
        // state reached by construction (R9) — and compare the whole footer.
        const built = page.getByTestId('built');
        if ((await built.count()) > 0) {
          await built.evaluate((el) => {
            el.textContent = 'January 2000';
          });
        }
        // The pulse names the last pull request and counts the rules (SPEC-0010
        // R12): it changes with every merge, so it is pinned the same way.
        // Pinned as markup, so the baseline shows the links that ship; and the
        // footer must have it, or the pin would pass having pinned nothing.
        const pulse = page.getByTestId('pulse');
        if (surface.name === 'footer') await expect(pulse).toHaveCount(1);
        if ((await pulse.count()) > 0) {
          await pulse.evaluate((el) => {
            const cls = el.querySelector('a')?.className ?? '';
            el.innerHTML = ` · last change <a class="${cls}">#100</a> · <a class="${cls}">10 specs, 100 rules in force</a>`;
          });
        }
        await expect(page.locator(surface.selector).first()).toHaveScreenshot(
          `${surface.name}-${scheme}.png`,
          surface.name === 'nav' ? {} : { stylePath: 'tests/fixtures/hide-sticky-nav.css' },
        );
      });
    }

    test('command palette', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('', { waitUntil: 'networkidle' });
      await page.locator('next-route-announcer').waitFor({ state: 'attached' });
      await expect(async () => {
        await page.keyboard.press('ControlOrMeta+k');
        await expect(page.getByRole('combobox')).toBeVisible({ timeout: 1000 });
      }).toPass();
      // The dialog is the full-viewport backdrop, and the backdrop is
      // translucent, so a baseline of it is mostly a baseline of the page
      // behind it. The panel is the thing this pins.
      await expect(page.locator('[role="dialog"] > div').first()).toHaveScreenshot(
        `palette-${scheme}.png`,
      );
    });

    test('404', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('this-page-does-not-exist/', { waitUntil: 'networkidle' });
      await page.locator('next-route-announcer').waitFor({ state: 'attached' });
      await settle(page);
      await expect(page).toHaveScreenshot(`not-found-${scheme}.png`, { fullPage: true });
    });
  });
}
