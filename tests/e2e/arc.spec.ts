import { test, expect } from '@playwright/test';

/**
 * No label on the arc is ever cut short (SPEC-0006 R8). The lanes are HTML so
 * their labels are text, and text can still be clipped by the box it sits in:
 * an era label is as wide as its era, so a long industry name in a short era,
 * or a company name on a narrow phone, would end in an ellipsis. jsdom has no
 * layout, so this is measured in a browser at the widths the site is read at,
 * including the narrowest phone the bar is designed for (360).
 */
const WIDTHS = [360, 412, 768, 1024, 1280];

for (const width of WIDTHS) {
  test(`cuts no arc label short at ${width}px`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'widths are set here, not by the project');
    // The wipe clips paint, not layout; reduced motion leaves the strip still.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height: 900 });
    await page.goto('');
    const arc = page.locator('#about .arc-draw');
    await arc.scrollIntoViewIfNeeded();

    const labels = arc.locator('[data-arc-era]');
    expect(await labels.count()).toBeGreaterThanOrEqual(5);
    const cut = await labels.evaluateAll((els) =>
      els
        .filter((el) => el.scrollWidth > el.clientWidth || el.getClientRects().length === 0)
        .map((el) => `${el.textContent} (${el.scrollWidth} > ${el.clientWidth})`),
    );
    expect(cut, 'labels that overflow their era').toEqual([]);

    // Each lane's header and its stated span fit too, and nothing scrolls sideways.
    const lanes = await arc
      .locator('[data-arc-lane]')
      .evaluateAll((els) => els.map((el) => el.scrollWidth <= el.clientWidth));
    expect(lanes).toEqual([true, true, true]);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  });
}

/**
 * The arc as the control (SPEC-0006 R15), where jsdom cannot go: what is
 * actually visible, where focus lands, what a hash scrolls to, and what paper
 * and a page without JavaScript show.
 */
test.describe('the arc’s panels', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'one browser is enough');
  });
  const hydrated = (page: import('@playwright/test').Page) =>
    page.locator('next-route-announcer').waitFor({ state: 'attached' });
  const visiblePanels = (page: import('@playwright/test').Page) =>
    page
      .locator('[data-arc-panel]')
      .evaluateAll((els) =>
        els.filter((el) => getComputedStyle(el).display !== 'none').map((el) => el.id),
      );

  test('opens one panel at a time, the first in time on load', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('');
    await hydrated(page);
    expect(await visiblePanels(page)).toEqual(['arc-aerospace']);
    const rail = page.getByRole('button', { name: /^Rail, / });
    await rail.click();
    expect(await visiblePanels(page)).toEqual(['arc-rail']);
    await expect(rail).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#arc-rail')).toContainText(/No photograph of my own work/);
    // At once under reduced motion: the stilling rule must outrank the one that
    // starts the fade, or the media query is decoration (found in review of #120).
    expect(
      await page.locator('#arc-rail').evaluate((el) => getComputedStyle(el).animationName),
    ).toBe('none');
  });

  test('moves between eras with the arrow keys and opens one with Enter', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('');
    await hydrated(page);
    await page.getByRole('button', { name: /^Aerospace, / }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('button', { name: /^Gadjoy Repair Services, / })).toBeFocused();
    await page.keyboard.press('Enter');
    expect(await visiblePanels(page)).toEqual(['arc-entrepreneurial']);
  });

  test('opens the panel a link names, and brings it into view', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('#arc-healthcare-robotics');
    await hydrated(page);
    expect(await visiblePanels(page)).toEqual(['arc-healthcare-robotics']);
    await expect(page.locator('#arc-healthcare-robotics')).toBeInViewport();
    // Just below the sticky bar, as every other anchor lands: the page's own
    // scroll-padding clears it, and a second margin on the target doubled it.
    const top = await page
      .locator('#arc-healthcare-robotics')
      .evaluate((el) => Math.round(el.getBoundingClientRect().top));
    expect(top).toBeGreaterThanOrEqual(60);
    expect(top).toBeLessThanOrEqual(100);
  });

  test('gives every era a target a thumb can hit, at the narrowest phone', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('');
    await hydrated(page);
    const small = await page.locator('[data-arc-open]').evaluateAll((els) =>
      els
        .map((el) => [el.getAttribute('aria-label'), el.getBoundingClientRect()] as const)
        .filter(([, r]) => r.width < 24 || r.height < 24)
        .map(([name, r]) => `${name}: ${Math.round(r.width)}×${Math.round(r.height)}`),
    );
    expect(small).toEqual([]);
  });

  test('shows every panel and no button with JavaScript off', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('');
    expect(await visiblePanels(page)).toEqual([
      'arc-aerospace',
      'arc-entrepreneurial',
      'arc-rail',
      'arc-healthcare-robotics',
      'arc-ai-native',
    ]);
    await expect(page.locator('[data-arc-open]').first()).toBeHidden();
    await context.close();
  });

  test('prints every panel', async ({ page }) => {
    await page.goto('');
    await hydrated(page);
    await page.emulateMedia({ media: 'print' });
    expect(await visiblePanels(page)).toHaveLength(5);
    // Every photograph on the paper, not only the ones that fit the first row.
    const cut = await page.locator('[data-arc-panel] figure').evaluateAll((figs) =>
      figs
        .filter((f) => {
          const panel = f.closest('[data-arc-panel]')!.getBoundingClientRect();
          const r = f.getBoundingClientRect();
          return r.right > panel.right + 1 || r.left < panel.left - 1;
        })
        .map((f) => f.querySelector('img')?.getAttribute('alt')),
    );
    expect(cut).toEqual([]);
  });
});
