import { test, expect } from '@playwright/test';

/**
 * The hero's receipts in a browser (SPEC-0006 R16): a native disclosure that
 * opens with no JavaScript, and a receipt that fits its card on a phone.
 */
test.describe('the hero’s receipts', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'widths are set here');
  });

  for (const width of [360, 1280]) {
    test(`opens a receipt inside its card at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('');
      const card = page
        .locator('#top details.receipt')
        .first()
        .locator('xpath=ancestor::div[contains(@class,"rounded-2xl")][1]');
      for (const summary of await page.locator('#top details.receipt > summary').all()) {
        await summary.click();
      }
      const cardBox = (await card.boundingBox())!;
      const spill = await page
        .locator('#top details.receipt dd')
        .evaluateAll(
          (dds, right) =>
            dds
              .filter((dd) => dd.getBoundingClientRect().right > (right as number) + 1)
              .map((dd) => dd.textContent),
          cardBox.x + cardBox.width,
        );
      expect(spill).toEqual([]);
      await expect(page.getByRole('link', { name: /patents\.google\.com/ })).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
    });
  }

  test('prints closed, opened or not, with no cue to tap', async ({ page }) => {
    await page.goto('');
    await page.locator('#top details.receipt > summary').first().click();
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('#top details.receipt dl').first()).toBeHidden();
    await expect(page.locator('#top .receipt-cue').first()).toBeHidden();
    // The number itself still prints.
    await expect(page.locator('#top details.receipt > summary').first()).toBeVisible();
  });

  test('opens with JavaScript off', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('');
    await page.locator('#top details.receipt > summary').nth(1).click();
    await expect(page.getByText(/K213279/).first()).toBeVisible();
    await context.close();
  });
});
