import { test, expect } from '@playwright/test';
import { profile } from '../../src/content/profile';

const SECTIONS = [
  'turning-points',
  'about',
  'work',
  'agents',
  'skills',
  'recommendations',
  'journey',
  'now',
  'writing',
  'credentials',
  'contact',
];

test('landing page renders all sections', async ({ page }) => {
  await page.goto('');

  // The H1 is the positioning claim; the name sits in the hero eyebrow.
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/production AI/i);
  await expect(page.locator('#top').getByText(profile.name)).toBeVisible();

  for (const id of SECTIONS) {
    await expect(page.locator(`#${id}`)).toBeAttached();
  }

  // Secondary work renders below the featured grid, as era chapters.
  await expect(
    page.locator('#work').getByRole('heading', { name: /more across the arc/i }),
  ).toBeAttached();
});

// The resume is withdrawn until it is corrected (SPEC-0010 R14). When one is named
// again, this becomes: the link resolves under the base path and serves a real PDF.
test('no page offers a resume, and the withdrawn file is not served', async ({ page }) => {
  for (const path of ['', 'work/gadjoy/', 'no-such-page/']) {
    await page.goto(path);
    await expect(page.getByRole('navigation', { name: /primary/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /resume/i })).toHaveCount(0);
  }
  const res = await page.request.get('Vivekanandb-Resume.pdf');
  expect(res.status()).toBe(404);
});

test('every page names a social card, under the base path, that is a real PNG', async ({
  request,
  baseURL,
}) => {
  const xml = await (await request.get(new URL('sitemap.xml', baseURL).toString())).text();
  const pages = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  expect(pages.length).toBeGreaterThan(5);

  const served = new Map<string, boolean>();
  for (const page of pages) {
    const html = await (await request.get(new URL(page, baseURL).toString())).text();
    for (const name of ['property="og:image"', 'name="twitter:image"']) {
      const card = new RegExp(`<meta ${name} content="([^"]*)"`).exec(html)?.[1];
      expect(card, `${page} has no ${name}`).toBeTruthy();
      expect(card, page).toMatch(/^https:\/\/[^/]+\/portfolio\//);

      // The card is generated, so it is served extensionless and Pages returns it
      // as octet-stream. The PNG signature is the only honest check.
      const { pathname, search } = new URL(card!.replace(/&amp;/g, '&'));
      if (!served.has(pathname)) {
        const res = await request.get(new URL(pathname + search, baseURL).toString());
        const head = (await res.body()).subarray(0, 4).toString('hex');
        served.set(pathname, res.status() === 200 && head === '89504e47');
      }
      expect(served.get(pathname), `${page} → ${pathname}`).toBe(true);
    }
  }
});

test('the marks and the manifest are linked and served', async ({ page, baseURL }) => {
  await page.goto('');
  for (const [rel, path] of [
    ['icon', 'icon.png'],
    ['apple-touch-icon', 'apple-icon.png'],
    ['manifest', 'manifest.webmanifest'],
  ] as const) {
    await expect(page.locator(`link[rel="${rel}"]`)).toHaveAttribute('href', /\/portfolio\//);
    const res = await page.request.get(new URL(path, baseURL).toString());
    expect(res.status(), `${path} should be served`).toBe(200);
  }

  // The legacy request every browser makes without being told to.
  const ico = await page.request.get(new URL('favicon.ico', baseURL).toString());
  expect(ico.status()).toBe(200);
});

test('mobile menu opens and navigates to a section', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'mobile viewport only');
  await page.goto('');
  await page.getByRole('button', { name: /open menu/i }).click();
  await page.locator('#mobile-menu').getByRole('link', { name: 'Skills' }).click();
  await expect(page).toHaveURL(/#skills$/);
  await expect(page.locator('#mobile-menu')).toHaveCount(0);
});

test('unknown paths get the custom 404 page', async ({ page }) => {
  const res = await page.goto('this-page-does-not-exist/');
  expect(res?.status()).toBe(404);
  await expect(page.getByText(/doesn’t exist/i)).toBeVisible();
  await expect(page.getByRole('link', { name: /back to the portfolio/i })).toBeVisible();
});

test.describe('dark mode', () => {
  test.use({ colorScheme: 'dark' });

  test('dark palette applies via prefers-color-scheme', async ({ page }) => {
    await page.goto('');
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(bg).toBe('rgb(19, 19, 22)');
  });
});

test('nav marks Contact active at the bottom of the page', async ({ page }) => {
  await page.goto('');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  // The mark a reader can see: the bar's row from lg, the section rail below it
  // (SPEC-0005 R8). Both carry it; only one is shown at a width.
  await expect(page.locator('nav a[aria-current="location"]:visible')).toHaveText('Contact');
});

test('hero leads with the domain arc, title, story proofs, and constellation', async ({ page }) => {
  await page.goto('');
  await expect(page.getByText('Aerospace → Healthcare Robotics → AI-Native')).toBeVisible();
  await expect(page.getByText('Staff Engineer · Internal Technical Co-founder')).toBeVisible();
  // Story-proof grid, one per era ("FDA-cleared" also appears in prose — exact match).
  await expect(page.getByText('on the App Store, built with AI agents')).toBeVisible();
  await expect(page.getByText('FDA-cleared', { exact: true })).toBeVisible();
  await expect(page.getByText('15,000+ repairs', { exact: true })).toBeVisible();
  // Brand constellation under the hero.
  await expect(page.getByText('Built for · shipped at')).toBeVisible();
  await expect(page.locator('#top').getByText('Godrej & Boyce')).toBeVisible();
  await expect(page.getByText(/open to/i)).toHaveCount(0);
});

test('testimonials link reaches the full recommendations page', async ({ page }) => {
  await page.goto('');
  const link = page.locator('#recommendations').getByRole('link', {
    name: /all \d+ recommendations/i,
  });
  await expect(link).toBeVisible();
  await link.click();
  await expect(page).toHaveURL(/\/recommendations\/$/);
  await expect(page.getByRole('heading', { level: 1, name: /recommendations/i })).toBeVisible();
  // Back link returns to the landing section.
  await expect(page.getByRole('link', { name: /back to the portfolio/i })).toBeVisible();
});

test('primary CTA scrolls to work and a featured project is visible', async ({ page }) => {
  await page.goto('');
  await page.getByRole('link', { name: 'View Work' }).click();
  await expect(page).toHaveURL(/#work$/);
  await expect(page.getByRole('heading', { name: 'Sanas Consumer Mobile App' })).toBeVisible();
});

test('ShowMore reveals the hidden flagships and earlier eras', async ({ page }) => {
  await page.goto('');
  // Fifth flagship starts hidden, appears after the disclosure click.
  const fifth = page.getByRole('heading', { name: 'Speech Intelligence Platform' });
  await expect(fifth).toBeHidden();
  await page.getByRole('button', { name: /show all \d+ flagships/i }).click();
  await expect(fifth).toBeVisible();
  // Era chapters disclose the same way.
  await page.getByRole('button', { name: /explore the earlier eras/i }).click();
  await expect(
    page.locator('#work').getByRole('link', { name: 'Admin Portal — Releases & Timezones' }),
  ).toBeVisible();
});

test('a project page renders its artifact image and docs list', async ({ page }) => {
  await page.goto('work/speech-intelligence/');
  const artifact = page.locator('img[src*="speech-intelligence-architecture"]');
  await expect(artifact).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Architecture & artifacts' })).toBeAttached();
  const doc = page.getByRole('link', { name: /architecture diagram — v1/i });
  const href = await doc.getAttribute('href');
  expect(href).toContain('/media/speech-intelligence-architecture-v1.jpg');
});
