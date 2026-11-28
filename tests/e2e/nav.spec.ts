import { test, expect } from '@playwright/test';

/**
 * The navigation bar fits its row at every width (SPEC-0005 R7, SPEC-0004 R16).
 *
 * It did not. From 640 to about 1000px the landing bar showed its eight links
 * beside the owner's name, wrapped the name onto two lines and pushed the
 * Resume button past the edge of the viewport — and nothing measured there:
 * the pixel baseline is 1280 wide and the mobile project is 412. Phones,
 * tablets in both orientations, a small laptop, the baseline width.
 */
const WIDTHS = [360, 390, 412, 640, 768, 820, 1024, 1280];

for (const path of ['', 'work/gadjoy/', 'work/', 'writing/the-body-the-wiring-the-brain/']) {
  test(`the navigation bar on ${path || 'the landing page'} fits at every width`, async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'one viewport sweep is enough');
    await page.goto(path);
    await page.evaluate(async () => {
      await document.fonts.ready;
      return document.fonts.status;
    });

    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 800 });
      const shape = await page
        .locator('header')
        .first()
        .evaluate((el) => {
          const spans = Array.from(el.querySelectorAll('nav a span'));
          const shown = spans.find((s) => getComputedStyle(s).display !== 'none')!;
          return {
            overflows: el.scrollWidth > el.clientWidth,
            // An inline element has one client rect per line box.
            nameLines: shown.getClientRects().length,
            name: shown.textContent,
          };
        });
      expect(shape.overflows, `${width}px: the bar overflows its viewport`).toBe(false);
      // The page, not just the bar (SPEC-0004 R24): a document wider than the
      // viewport is zoomed out to fit on a phone, and every tap lands somewhere else.
      const page_ = await page.evaluate(() => ({
        doc: document.documentElement.scrollWidth,
        view: document.documentElement.clientWidth,
      }));
      expect(
        page_.doc,
        `${width}px: the page scrolls sideways (${page_.doc} > ${page_.view})`,
      ).toBe(page_.view);
      expect(
        shape.nameLines,
        `${width}px: "${shape.name}" wraps onto ${shape.nameLines} lines`,
      ).toBe(1);
    }
  });
}

test('the landing bar swaps its link row for the menu button where the row stops fitting', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'one viewport sweep is enough');
  await page.goto('');
  // The bar's own row; the section rail below lg is a list of its own (R8).
  const row = page.getByRole('navigation', { name: 'Primary' }).locator('ul');
  const menu = page.getByRole('button', { name: /open menu/i });

  await page.setViewportSize({ width: 1024, height: 800 });
  await expect(row).toBeVisible();
  await expect(menu).toBeHidden();

  await page.setViewportSize({ width: 1023, height: 800 });
  await expect(row).toBeHidden();
  await expect(menu).toBeVisible();
});

/**
 * The section rail for the thumb (SPEC-0005 R8): under the bar on a phone,
 * sticky with it, gone from the large breakpoint; a tap lands its section
 * clear of both; the section in view stays marked and in sight in the rail.
 */
test.describe('the section rail', () => {
  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'widths are set here');
    await page.emulateMedia({ reducedMotion: 'reduce' });
  });
  const rail = (page: import('@playwright/test').Page) =>
    page.getByRole('navigation', { name: 'Sections' });
  const hydrated = (page: import('@playwright/test').Page) =>
    page.locator('next-route-announcer').waitFor({ state: 'attached' });

  test('sits under the bar on a phone and stays there, and is gone at lg', async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 800 });
    await page.goto('');
    await expect(rail(page)).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 4000));
    const box = (await rail(page).boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(130);
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(rail(page)).toBeHidden();
  });

  test('lands a tapped section clear of the bar and the rail', async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 800 });
    await page.goto('');
    await hydrated(page);
    await rail(page).getByRole('link', { name: 'Journey' }).click();
    await expect(page).toHaveURL(/#journey$/);
    const header = (await page.locator('header').first().boundingBox())!;
    const top = await page
      .locator('#journey')
      .evaluate((el) => Math.round(el.getBoundingClientRect().top));
    expect(top).toBeGreaterThanOrEqual(Math.floor(header.y + header.height) - 1);
    expect(top).toBeLessThanOrEqual(Math.ceil(header.y + header.height) + 40);
  });

  test('grows the anchor offset only where there is a rail', async ({ page }) => {
    // A post's own bar has no rail: an "In this post" entry lands just under
    // it, not a rail's height lower (found in review of #122).
    await page.setViewportSize({ width: 412, height: 800 });
    await page.goto('writing/the-body-the-wiring-the-brain/');
    await hydrated(page);
    const entry = page.getByRole('navigation', { name: 'In this post' }).getByRole('link').nth(1);
    const id = (await entry.getAttribute('href'))!.slice(1);
    await entry.click();
    const bottom = await page
      .locator('header')
      .first()
      .evaluate((el) => el.getBoundingClientRect().bottom);
    const top = await page.locator(`[id="${id}"]`).evaluate((el) => el.getBoundingClientRect().top);
    expect(top).toBeGreaterThanOrEqual(bottom - 1);
    expect(top).toBeLessThanOrEqual(bottom + 24);
  });

  test('keeps the section in view marked, and in sight inside the rail', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('');
    await hydrated(page);
    await page.locator('#writing').evaluate((el) => el.scrollIntoView({ block: 'start' }));
    const writing = rail(page).getByRole('link', { name: 'Writing' });
    await expect(writing).toHaveAttribute('aria-current', 'location');
    const before = await page.evaluate(() => window.scrollY);
    await expect
      .poll(async () => {
        const r = (await rail(page).boundingBox())!;
        const l = (await writing.boundingBox())!;
        return l.x >= r.x - 1 && l.x + l.width <= r.x + r.width + 1;
      })
      .toBe(true);
    // Bringing the link into sight moved the rail, not the page.
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
  });
});
