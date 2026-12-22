import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor, within } from '@testing-library/react';
import { Nav } from '@/components/Nav';
import { CaseStudyNav } from '@/components/CaseStudyNav';
import { profile } from '@/content';
import { PALETTE_EVENT } from '@/lib/palette';

describe('Nav mobile menu', () => {
  it('toggles the menu and aria-expanded on button click', () => {
    render(<Nav />);
    const button = screen.getByRole('button', { name: /open menu/i });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    // The desktop row is always in the DOM, beside the menu (the rail has its own list).
    expect(
      within(screen.getByRole('navigation', { name: 'Primary' })).getByRole('list'),
    ).toBeTruthy();

    fireEvent.click(button);
    expect(screen.getByRole('button', { name: /close menu/i })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(document.getElementById('mobile-menu')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /close menu/i }));
    expect(document.getElementById('mobile-menu')).not.toBeInTheDocument();
  });

  it('closes the menu when a link is clicked', () => {
    render(<Nav />);
    fireEvent.click(screen.getByRole('button', { name: /open menu/i }));
    const menu = document.getElementById('mobile-menu')!;
    const skillsLink = Array.from(menu.querySelectorAll('a')).find(
      (a) => a.textContent === 'Skills',
    )!;
    fireEvent.click(skillsLink);
    expect(document.getElementById('mobile-menu')).not.toBeInTheDocument();
  });
});

/**
 * The theme toggle and the scroll spy are the two pieces of Nav that only run
 * in a browser, and both were uncovered: the toggle's click handler, its
 * localStorage failure path, and the whole IntersectionObserver effect.
 */
describe('Nav section rail (SPEC-0005 R8)', () => {
  it('carries the bar’s eight links, in order, inside the sticky header, below lg only', () => {
    render(<Nav />);
    const rail = screen.getByRole('navigation', { name: 'Sections' });
    expect(rail.closest('header')).not.toBeNull();
    expect(rail.className).toMatch(/\blg:hidden\b/);
    const links = within(rail).getAllByRole('link');
    expect(links.map((a) => a.textContent)).toEqual([
      'Why',
      'Work',
      'Agents',
      'Skills',
      'Praise',
      'Journey',
      'Writing',
      'Contact',
    ]);
    expect(links.map((a) => a.getAttribute('href'))).toEqual(
      within(screen.getByRole('navigation', { name: 'Primary' }))
        .getAllByRole('link')
        .map((a) => a.getAttribute('href'))
        .filter((h) => h?.startsWith('#') && h !== '#top'),
    );
  });
});

describe('Nav theme toggle', () => {
  afterEach(() => {
    delete document.documentElement.dataset.theme;
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('offers dark when the page is light, and flips on click', () => {
    render(<Nav />);
    const button = screen.getByRole('button', { name: /switch to dark theme/i });

    fireEvent.click(button);

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(screen.getByRole('button', { name: /switch to light theme/i })).toBeInTheDocument();
  });

  it('flips back to light on a second click', () => {
    render(<Nav />);
    fireEvent.click(screen.getByRole('button', { name: /switch to dark theme/i }));
    fireEvent.click(screen.getByRole('button', { name: /switch to light theme/i }));

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('theme')).toBe('light');
  });

  it('reflects a theme already chosen before paint', () => {
    document.documentElement.dataset.theme = 'dark';
    render(<Nav />);
    // Already dark, so the button offers the other direction.
    expect(screen.getByRole('button', { name: /switch to light theme/i })).toBeInTheDocument();
  });

  it('follows the OS preference when nothing has been chosen', () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: true,
      media: '(prefers-color-scheme: dark)',
      addEventListener: () => {},
      removeEventListener: () => {},
    } as unknown as MediaQueryList);

    render(<Nav />);
    expect(screen.getByRole('button', { name: /switch to light theme/i })).toBeInTheDocument();
  });

  it('follows the OS when it changes while the page is open', () => {
    let dark = false;
    const listeners = new Set<() => void>();
    vi.spyOn(window, 'matchMedia').mockImplementation(
      () =>
        ({
          get matches() {
            return dark;
          },
          addEventListener: (_: string, fn: () => void) => listeners.add(fn),
          removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
        }) as unknown as MediaQueryList,
    );

    const { unmount } = render(<Nav />);
    expect(screen.getByRole('button', { name: /switch to dark theme/i })).toBeInTheDocument();

    dark = true;
    act(() => listeners.forEach((notify) => notify()));
    expect(screen.getByRole('button', { name: /switch to light theme/i })).toBeInTheDocument();

    unmount();
    expect(listeners.size).toBe(0);
  });

  it('still switches the theme when localStorage refuses to persist it', () => {
    // Private mode: setItem throws. The page must still change appearance.
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError');
    });

    render(<Nav />);
    expect(() =>
      fireEvent.click(screen.getByRole('button', { name: /switch to dark theme/i })),
    ).not.toThrow();
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});

describe('Nav scroll spy', () => {
  type IOCallback = (entries: { isIntersecting: boolean; target: { id: string } }[]) => void;
  let callbacks: IOCallback[] = [];
  let disconnects: ReturnType<typeof vi.fn>[] = [];
  let original: typeof IntersectionObserver;

  beforeEach(() => {
    callbacks = [];
    disconnects = [];
    original = globalThis.IntersectionObserver;
    class StubObserver {
      disconnect = vi.fn();
      constructor(cb: IOCallback) {
        callbacks.push(cb);
        disconnects.push(this.disconnect);
      }
      observe = vi.fn();
      unobserve = vi.fn();
      takeRecords = () => [];
      root = null;
      rootMargin = '';
      thresholds = [];
    }
    globalThis.IntersectionObserver = StubObserver as unknown as typeof IntersectionObserver;
  });

  /** Redefining these leaks into every later test in the file if not undone. */
  const redefined: [object, string][] = [];
  function redefine(target: object, prop: string, value: number) {
    redefined.push([target, prop]);
    Object.defineProperty(target, prop, { configurable: true, value });
  }

  afterEach(() => {
    globalThis.IntersectionObserver = original;
    document.body.innerHTML = '';
    for (const [target, prop] of redefined.splice(0)) {
      delete (target as Record<string, unknown>)[prop];
    }
  });

  /** The spy only observes sections that exist, so the page must supply them. */
  function withSections() {
    for (const id of ['turning-points', 'work', 'skills']) {
      const section = document.createElement('section');
      section.id = id;
      document.body.appendChild(section);
    }
  }

  it('marks the nav link for the section in view', async () => {
    withSections();
    render(<Nav />);
    expect(callbacks).toHaveLength(1);

    act(() => callbacks[0]([{ isIntersecting: true, target: { id: 'work' } }]));

    await waitFor(() => {
      const work = screen.getAllByRole('link', { name: 'Work' })[0];
      expect(work).toHaveAttribute('aria-current', 'location');
    });
    expect(screen.getAllByRole('link', { name: 'Skills' })[0]).not.toHaveAttribute('aria-current');
  });

  it('marks the same section in the rail below the bar (SPEC-0005 R8)', async () => {
    withSections();
    render(<Nav />);
    act(() => callbacks[0]([{ isIntersecting: true, target: { id: 'skills' } }]));
    const rail = screen.getByRole('navigation', { name: 'Sections' });
    await waitFor(() =>
      expect(within(rail).getByRole('link', { name: 'Skills' })).toHaveAttribute(
        'aria-current',
        'location',
      ),
    );
    expect(within(rail).getByRole('link', { name: 'Work' })).not.toHaveAttribute('aria-current');
  });

  it('ignores sections leaving the band', async () => {
    withSections();
    render(<Nav />);
    act(() => callbacks[0]([{ isIntersecting: false, target: { id: 'work' } }]));
    await waitFor(() =>
      expect(screen.getAllByRole('link', { name: 'Work' })[0]).not.toHaveAttribute('aria-current'),
    );
  });

  it('highlights Contact at the bottom of the page, which is too short to observe', async () => {
    withSections();
    redefine(document.documentElement, 'scrollHeight', 1000);
    redefine(window, 'innerHeight', 800);
    redefine(window, 'scrollY', 200);

    render(<Nav />);
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });

    await waitFor(() =>
      expect(screen.getAllByRole('link', { name: 'Contact' })[0]).toHaveAttribute(
        'aria-current',
        'location',
      ),
    );
  });

  it('clears the Contact mark on leaving the bottom, so scrolling back up never shows it over the hero', async () => {
    withSections();
    redefine(document.documentElement, 'scrollHeight', 1000);
    redefine(window, 'innerHeight', 800);
    redefine(window, 'scrollY', 200);
    render(<Nav />);
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    await waitFor(() =>
      expect(screen.getAllByRole('link', { name: 'Contact' })[0]).toHaveAttribute(
        'aria-current',
        'location',
      ),
    );
    // Back to the top: nothing in the band yet, so nothing is marked.
    redefine(window, 'scrollY', 0);
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    await waitFor(() =>
      expect(screen.getAllByRole('link', { name: 'Contact' })[0]).not.toHaveAttribute(
        'aria-current',
      ),
    );
  });

  it('stops observing when the nav unmounts', () => {
    withSections();
    const { unmount } = render(<Nav />);
    unmount();
    expect(disconnects[0]).toHaveBeenCalled();
  });

  it('degrades quietly where IntersectionObserver is unavailable', () => {
    globalThis.IntersectionObserver = undefined as unknown as typeof IntersectionObserver;
    expect(() => render(<Nav />)).not.toThrow();
    expect(screen.getAllByRole('link', { name: 'Work' })[0]).not.toHaveAttribute('aria-current');
  });
});

/**
 * The owner's name in the two navigation bars (SPEC-0004 R16). On a phone both
 * bars wrapped the full name onto two lines — the subpage bar beside a wrapped
 * "All projects", the landing bar beside its toggle and button. (The name
 * itself is deliberately not written here: the naming contract forbids the
 * literal anywhere outside content, comments included, because a comment is
 * how it ends up pasted into code.) Below the small breakpoint the bars show
 * the authored short form; from it upward, the full name. `hidden` is
 * display:none, so only one of the two is ever in the accessibility tree.
 */
describe('the owner’s name in the navigation bars', () => {
  it.each([
    ['the landing nav', () => <Nav />],
    ['the subpage nav', () => <CaseStudyNav />],
  ])('%s shows the short form below sm and the full name from sm up', (_label, make) => {
    const { container } = render(make());
    const short = container.querySelector('span.sm\\:hidden');
    const full = container.querySelector('span.hidden.sm\\:inline');
    expect(short?.textContent).toBe(profile.shortName);
    expect(full?.textContent).toBe(profile.name);
    // Both sit inside the one link home, so the target is the same either way.
    expect(short?.closest('a')).toBe(full?.closest('a'));
    expect(short?.closest('a')?.getAttribute('href')).toMatch(/^(\/|#top)$/);
  });
});

/**
 * The landing link row (SPEC-0005 R7). Eight links, the toggle and the Resume
 * button need about 890px beside the full name; shown from `sm`, the row
 * overflowed the viewport from 640 to about 1000px and nothing measured there.
 * The classes are the cheap pin; `tests/e2e/nav.spec.ts` measures the bar.
 */
describe('the subpage bar on a phone', () => {
  it('keeps the way back and the resume, and folds the Writing link away below sm', () => {
    render(<CaseStudyNav />);
    const writing = screen.getByRole('link', { name: 'Writing' });
    expect(writing.className.split(' ')).toEqual(expect.arrayContaining(['hidden', 'sm:inline']));
    expect(screen.getByRole('link', { name: 'All projects' }).className).not.toMatch(/\bhidden\b/);
    expect(screen.getByRole('link', { name: 'Resume' }).className).not.toMatch(/\bhidden\b/);
  });
});

describe('the landing link row', () => {
  it('appears only from lg, and the menu button serves every width below it', () => {
    render(<Nav />);
    const row = document.querySelector('header nav ul')!;
    expect(row.className.split(' ')).toEqual(expect.arrayContaining(['hidden', 'lg:flex']));
    expect(row.className).not.toMatch(/\b(sm|md):flex\b/);

    const button = screen.getByRole('button', { name: /open menu/i });
    expect(button.className.split(' ')).toContain('lg:hidden');
    fireEvent.click(button);
    expect(document.getElementById('mobile-menu')!.className.split(' ')).toContain('lg:hidden');
  });
});

/** The palette is findable (SPEC-0011 R10): a button in the bar, a row in the menu, one event. */
describe('the search affordance', () => {
  it('shows a ⌘K button from lg that opens the palette with an empty query', () => {
    const seen = vi.fn();
    window.addEventListener(PALETTE_EVENT, seen as EventListener, { once: true });
    render(<Nav />);
    const button = screen.getByRole('button', { name: /search the site/i });
    expect(button.className.split(' ')).toContain('lg:inline-flex');
    expect(button.textContent).toContain('⌘K');
    fireEvent.click(button);
    expect((seen.mock.calls[0][0] as CustomEvent).detail).toEqual({ query: '' });
  });

  it('offers Search in the mobile menu, which opens the palette and closes the menu', () => {
    const seen = vi.fn();
    window.addEventListener(PALETTE_EVENT, seen as EventListener, { once: true });
    render(<Nav />);
    fireEvent.click(screen.getByRole('button', { name: /open menu/i }));
    const row = document.getElementById('mobile-menu')!;
    fireEvent.click(
      Array.from(row.querySelectorAll('button')).find((b) => /search/i.test(b.textContent ?? ''))!,
    );
    expect(seen).toHaveBeenCalledTimes(1);
    expect(document.getElementById('mobile-menu')).not.toBeInTheDocument();
  });
});
