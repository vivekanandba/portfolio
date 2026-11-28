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
