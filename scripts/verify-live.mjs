#!/usr/bin/env node
/**
 * Post-deploy verification: does the running site work, and is it the thing we
 * just built?
 *
 * CON-COV-001 has said since 2026-08-08 that application coverage says nothing
 * about whether software ships, and listed these checks. Nothing implemented
 * them. Every live check before this one was typed by hand on the day, which
 * means it was skipped on every other day (SPEC-0003).
 *
 *   node scripts/verify-live.mjs [--base <url>] [--commit <sha>]
 *
 * --commit is the SHA the deploy job just built. Given it, this fails when the
 * site is serving anything else — the case where a deploy "succeeded" while an
 * older run's artifact is live, which no green checkmark catches (CON-VER-003).
 *
 * Exits non-zero listing every failure, not just the first, so one run tells you
 * everything that is wrong.
 */
const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};

const BASE = (flag('base', 'https://vivekanandba.github.io/portfolio') ?? '').replace(/\/$/, '');
const EXPECT_COMMIT = flag('commit');

// Everything after the route loop. Counted here so the summary cannot drift
// from reality the way a hardcoded `+ 6` did.
const NAMED_CHECKS = 12;

const failures = [];
const notes = [];
const fail = (what, detail) => failures.push(`${what}\n      ${detail}`);

async function get(path, init) {
  const url = `${BASE}${path}`;
  try {
    const res = await fetch(url, { redirect: 'follow', ...init });
    return { res, url };
  } catch (error) {
    return { error, url };
  }
}

async function check(name, path, assert) {
  const { res, url, error } = await get(path);
  if (error) return fail(name, `${url} — request failed: ${error.message}`);
  try {
    await assert(res, url);
    console.log(`  ok    ${name}`);
  } catch (e) {
    fail(name, `${url} — ${e.message}`);
    console.log(`  FAIL  ${name}`);
  }
}

const expect = (condition, message) => {
  if (!condition) throw new Error(message);
};

console.log(`Verifying ${BASE}\n`);

// 1. Every route answers. A 404 here is a routing or base-path regression.
const ROUTES = [
  '/',
  '/work/',
  '/work/aircare/',
  '/writing/',
  '/archive/legend/',
  '/recommendations/',
  '/feed.xml',
  '/sitemap.xml',
  '/version.json',
  // The marks. /favicon.ico especially: browsers request it whether or not the
  // document links to it, and the site answered 404 to every one of them until
  // SPEC-0004 R9 (#73).
  '/favicon.ico',
  '/icon.png',
  '/apple-icon.png',
  '/manifest.webmanifest',
  // The installable half (SPEC-0004 R17–R19): the worker, its offline
  // fallback, and the sizes an install prompt requires.
  '/sw.js',
  '/offline/',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-512-maskable.png',
];
for (const route of ROUTES) {
  await check(`GET ${route}`, route, (res) => expect(res.ok, `status ${res.status}`));
}

// 2. The deployed commit is the commit that was built.
await check('serves the commit that was built', '/version.json', async (res) => {
  const body = await res.json();
  expect(body.commit, 'version.json has no commit');
  if (!EXPECT_COMMIT) {
    notes.push(`deployed commit ${body.commit} (no --commit given, so not compared)`);
    return;
  }
  expect(
    body.commit === EXPECT_COMMIT,
    `deployed ${body.commit}, expected ${EXPECT_COMMIT} — an older run is live`,
  );
});

// 3. The document links its marks, so a browser finds them without guessing.
await check('links its marks and its manifest', '/', async (res) => {
  const html = await res.text();
  for (const rel of ['icon', 'apple-touch-icon', 'manifest']) {
    const href = new RegExp(`<link rel="${rel}"[^>]*href="([^"]*)"`).exec(html)?.[1];
    expect(href, `no <link rel="${rel}">`);
    expect(href.includes('/portfolio/'), `${rel} href drops the base path: ${href}`);
  }
});

// 4. The manifest parses and agrees with the page about the theme colour.
await check('serves a valid manifest', '/manifest.webmanifest', async (res) => {
  const body = await res.json();
  expect(body.name, 'manifest has no name');
  expect(Array.isArray(body.icons) && body.icons.length > 0, 'manifest lists no icons');
  expect(body.theme_color === '#FAFAF7', `manifest theme_color is ${body.theme_color}`);
  expect(body.display === 'standalone', `manifest display is ${body.display}, not standalone`);
  const sizes = body.icons.map((i) => i.sizes);
  for (const s of ['192x192', '512x512']) expect(sizes.includes(s), `manifest lacks a ${s} icon`);
  expect(
    body.icons.some((i) => i.purpose === 'maskable'),
    'manifest has no maskable icon',
  );
});

// 4b. Every URL the manifest declares is resolved against the manifest's own
//     address — the way a browser does it — never at a path this script
//     assumes, and fetched there. The five icons once resolved to the account
//     root and 404ed while every check above passed (2026-09-26); start_url and
//     the shortcuts are resolved the same way and would fail the same way.
await check(
  'every URL the manifest declares resolves where the manifest points',
  '/manifest.webmanifest',
  async (res) => {
    const body = await res.json();
    const manifestUrl = `${BASE}/manifest.webmanifest`;
    const declared = [
      ...body.icons.map((i) => ({ what: `icon ${i.src}`, href: i.src, type: /^image\/png/ })),
      { what: `start_url ${body.start_url}`, href: body.start_url, type: /^text\/html/ },
      ...(body.shortcuts ?? []).map((s) => ({
        what: `shortcut ${s.url}`,
        href: s.url,
        type: /^text\/html/,
      })),
    ];
    for (const { what, href, type } of declared) {
      const url = new URL(href, manifestUrl).toString();
      expect(url.startsWith(`${BASE}/`), `${what} resolves outside the site: ${url}`);
      const r = await fetch(url);
      expect(r.status === 200, `${what} → ${url} returned ${r.status}`);
      const got = r.headers.get('content-type') ?? '';
      expect(type.test(got), `${what} → ${url} is ${got}`);
    }
  },
);

// 5. The worker on the live site is the one this commit built. A worker left
//    over from an earlier deploy would keep serving an earlier shell, and no
//    other check would notice.
await check('serves the service worker for this build', '/sw.js', async (res) => {
  const src = await res.text();
  expect(src.includes("addEventListener('fetch'"), 'sw.js does not look like a service worker');
  const cache = /const CACHE = 'portfolio-([^']+)'/.exec(src)?.[1];
  expect(cache, 'sw.js names no cache');
  if (EXPECT_COMMIT) {
    expect(
      cache === EXPECT_COMMIT,
      `sw.js caches under ${cache}, expected ${EXPECT_COMMIT} — an older worker is live`,
    );
  } else {
    notes.push(`sw.js cache is portfolio-${cache} (no --commit given, so not compared)`);
  }
});

// 6. The security policy survived the deploy, and still says what it should.
await check('carries its security policy', '/', async (res) => {
  const html = await res.text();
  const policy = /<meta http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(html)?.[1];
  expect(policy, 'no Content-Security-Policy meta tag');
  const decoded = policy.replace(/&#x27;/g, "'").replace(/&amp;/g, '&');
  for (const directive of ["default-src 'self'", "object-src 'none'", "base-uri 'self'"]) {
    expect(decoded.includes(directive), `policy is missing ${directive}`);
  }
  expect(html.includes('name="referrer"'), 'no referrer policy');
});

// 7. Canonical URLs carry the base path. Dropping it is silent and poisons search.
await check('canonical URLs keep the base path', '/writing/', async (res) => {
  const html = await res.text();
  const canonical = /<link rel="canonical" href="([^"]*)"/.exec(html)?.[1];
  expect(canonical, 'no canonical link');
  expect(canonical.startsWith(BASE), `canonical is ${canonical}`);
});

// 8. The social card is a real PNG. Extensionless and served as octet-stream by
//    Pages, so the signature is the only honest check, not the content type.
//    Its address must carry the base path: this once stripped `/portfolio`
//    before fetching, so a card address without it would have passed.
await check('every kind of page has a real social card', '/', async () => {
  for (const page of ROUTES.filter((r) => r.endsWith('/'))) {
    const { res } = await get(page);
    const html = (await res?.text()) ?? '';
    const card = /<meta property="og:image" content="([^"]*)"/.exec(html)?.[1];
    expect(card, `${page} has no og:image`);
    const url = card.replace(/&amp;/g, '&');
    expect(url.startsWith(`${BASE}/`), `${page} names ${url}, outside ${BASE}`);
    const { res: img } = await get(url.slice(BASE.length));
    expect(img?.ok, `${page} names ${url}, which returned ${img?.status}`);
    const head = Buffer.from(await img.arrayBuffer())
      .subarray(0, 4)
      .toString('hex');
    expect(head === '89504e47', `${url} is not a PNG (starts ${head})`);
  }
});

// 9. The feed parses and has one entry per published post.
await check('the feed is well-formed Atom', '/feed.xml', async (res) => {
  const xml = await res.text();
  expect(xml.trimStart().startsWith('<?xml'), 'feed does not start with an XML declaration');
  expect(xml.includes('<feed'), 'feed has no <feed> element');
  const entries = (xml.match(/<entry>/g) ?? []).length;
  expect(entries > 0, 'feed has no entries');
  notes.push(`feed carries ${entries} entries`);
});

// 10. The language the site removed must stay removed. This is the one check
//    that guards meaning rather than mechanics: a regression here republishes
//    hedging that reads as though the author is unsure of their own record.
// 10. The arc is drawn from the roles and describes itself (SPEC-0006 R8–R11).
//     The description is computed, so its shape is checkable without knowing
//     the roles; its title once shipped empty (SPEC-0011 R9).
// 11. Every photograph in the strip is served as an image (SPEC-0006 R12).
await check('serves every photograph in the strip', '/', async (res) => {
  const html = await res.text();
  const section = /<section id="strip"[\s\S]*?<\/section>/.exec(html)?.[0] ?? '';
  const srcs = [...section.matchAll(/<img[^>]+src="([^"]+)"/g)].map((m) => m[1]);
  expect(srcs.length >= 6, `the strip has ${srcs.length} images`);
  for (const src of srcs) {
    const url = new URL(src, `${BASE}/`).toString();
    const r = await fetch(url);
    expect(r.status === 200, `${src} returned ${r.status}`);
    expect((r.headers.get('content-type') ?? '').startsWith('image/'), `${src} is not an image`);
  }
});

await check('draws the arc with a computed description', '/', async (res) => {
  const html = await res.text();
  const title = /<span id="arc-title"[^>]*>([^<]*)<\/span>/.exec(html)?.[1] ?? '';
  expect(/^The career, \d{4} to now$/.test(title), `arc title is "${title}"`);
  const desc = /<span id="arc-desc"[^>]*>([^<]*)<\/span>/.exec(html)?.[1] ?? '';
  expect(
    /^\d+ years?(?: and \d+ months?)?, [A-Z][a-z]+ \d{4} to [A-Z][a-z]+ \d{4}, in \d+ roles? with (no gap between them|a gap of|gaps of)/.test(
      desc,
    ),
    `arc description is "${desc.slice(0, 80)}"`,
  );
  expect(html.includes('class="arc-draw'), 'the strip is not in the page');
});

await check('no disclaimer language has crept back', '/', async (res) => {
  const patterns = [
    /\bcannot claim\b/i,
    /\bnot able to recall\b/i,
    /\bstays a memory\b/i,
    /not written down anywhere/i,
  ];
  const text = (await res.text()).replace(/<[^>]+>/g, ' ');
  const found = patterns.filter((p) => p.test(text)).map(String);
  expect(found.length === 0, `found ${found.join(', ')}`);
});

for (const note of notes) console.log(`  note  ${note}`);

if (failures.length > 0) {
  console.error(`\n${failures.length} check${failures.length === 1 ? '' : 's'} failed:\n`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}

console.log(`\nAll ${ROUTES.length + NAMED_CHECKS} checks passed against ${BASE}.`);
