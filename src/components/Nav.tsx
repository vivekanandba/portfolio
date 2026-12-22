'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { asset } from '@/lib/asset';
import { profile } from '@/content';
import { openPalette } from '@/lib/palette';

const LINKS = [
  { href: '#turning-points', label: 'Why' },
  { href: '#work', label: 'Work' },
  { href: '#agents', label: 'Agents' },
  { href: '#skills', label: 'Skills' },
  { href: '#recommendations', label: 'Praise' },
  { href: '#journey', label: 'Journey' },
  { href: '#writing', label: 'Writing' },
  { href: '#contact', label: 'Contact' },
];

type Theme = 'light' | 'dark';

const DARK_QUERY = '(prefers-color-scheme: dark)';

/** The theme on screen: the visitor's choice if there is one, else the OS's. */
function themeOnScreen(): Theme {
  const chosen = document.documentElement.dataset.theme as Theme | undefined;
  return chosen ?? (window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light');
}

/** Both things that change it: the data-theme override and the OS setting. */
function onThemeChange(notify: () => void) {
  const os = window.matchMedia(DARK_QUERY);
  os.addEventListener('change', notify);
  const override = new MutationObserver(notify);
  override.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  return () => {
    os.removeEventListener('change', notify);
    override.disconnect();
  };
}

/** Manual light/dark toggle. Layers a data-theme override on top of the OS
 *  default (see globals.css); the pre-paint script in layout.tsx applies any
 *  saved choice before render, so this only reflects and flips it. */
function ThemeToggle() {
  // null while server-rendering and hydrating, so both renders agree (no
  // hydration mismatch); the real value is read from the DOM/OS after that.
  const theme = useSyncExternalStore<Theme | null>(onThemeChange, themeOnScreen, () => null);
  // Counts toggles so the icon's entrance plays on a press, never on page load.
  const [presses, setPresses] = useState(0);

  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('theme', next);
    } catch {
      /* private mode / storage disabled — the choice just won't persist */
    }
    setPresses((n) => n + 1);
  };

  // Pre-mount default: assume light, so we show the "switch to dark" (moon) icon.
  const isDark = theme === 'dark';
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="text-muted hover:text-ink p-1 transition-colors"
    >
      {/* Re-keyed on each press so the new icon enters (SPEC-0011 R11). */}
      <svg
        key={presses}
        aria-hidden="true"
        width="18"
        height="18"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={presses > 0 ? 'icon-in' : undefined}
      >
        {isDark ? (
          // Sun
          <>
            <circle cx="10" cy="10" r="3.5" />
            <path d="M10 1.5v2M10 16.5v2M1.5 10h2M16.5 10h2M4 4l1.4 1.4M14.6 14.6L16 16M16 4l-1.4 1.4M5.4 14.6L4 16" />
          </>
        ) : (
          // Moon
          <path d="M16.5 11.5A6.5 6.5 0 1 1 8.5 3.5a5 5 0 0 0 8 8Z" />
        )}
      </svg>
    </button>
  );
}

/** Sticky top nav with anchor links + a persistent resume CTA. */
export function Nav() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('');
  const rail = useRef<HTMLUListElement>(null);

  // Keep the marked section in sight inside the rail (SPEC-0005 R8): the rail
  // scrolls, the page does not, so this never calls scrollIntoView.
  useEffect(() => {
    const row = rail.current;
    const link = active ? row?.querySelector<HTMLElement>(`a[href="${active}"]`) : null;
    if (!row || !link) return;
    // Measured against the rail itself: the link's offsetParent is the header.
    const delta = link.getBoundingClientRect().left - row.getBoundingClientRect().left;
    row.scrollTo?.({ left: row.scrollLeft + delta - (row.clientWidth - link.offsetWidth) / 2 });
  }, [active]);

  // Highlight the nav link for the section currently in view.
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const sections = LINKS.map((l) => document.getElementById(l.href.slice(1))).filter(
      (el): el is HTMLElement => el !== null,
    );
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(`#${entry.target.id}`);
        }
      },
      // A band around the upper-middle of the viewport decides the active section.
      { rootMargin: '-25% 0px -65% 0px' },
    );
    sections.forEach((s) => io.observe(s));

    // The footer is too short to ever reach the observer band, so a
    // bottom-of-page check owns the Contact highlight.
    const onScroll = () => {
      const doc = document.documentElement;
      if (window.innerHeight + window.scrollY >= doc.scrollHeight - 4) {
        setActive('#contact');
      } else {
        // Leaving the bottom clears the mark; the section that enters the band
        // takes over. Without this, Contact stayed highlighted over the hero
        // after a scroll to the bottom and back (SPEC-0005 R5).
        setActive((a) => (a === '#contact' ? '' : a));
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    return () => {
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  }, []);
  return (
    <header className="border-hairline bg-paper/80 sticky top-0 z-50 border-b backdrop-blur-sm">
      <nav
        aria-label="Primary"
        className="max-w-shell mx-auto flex items-center justify-between px-6 py-4"
      >
        <a href="#top" className="text-ink text-sm font-semibold tracking-tight no-underline">
          {/* Below `sm` the surname wraps onto a second line beside the toggle
              and the button: the bar fits the full name from about 400px, and
              many phones are narrower (SPEC-0004 R16). `hidden` is display:none,
              so assistive tech hears exactly one name. */}
          <span className="sm:hidden">{profile.shortName}</span>
          <span className="hidden sm:inline">{profile.name}</span>
        </a>
        <div className="flex items-center gap-4 sm:gap-6">
          {/* Eight links, the toggle and the Resume button need about 890px
              beside the full name, so this row appears only from `lg`; the menu
              button serves everything narrower. Shown from `sm`, it overflowed
              the viewport until about 1000px (SPEC-0005 R7). */}
          <ul className="hidden items-center gap-6 lg:flex">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  aria-current={active === l.href ? 'location' : undefined}
                  className={`text-sm no-underline transition-colors ${
                    active === l.href ? 'text-accent font-medium' : 'text-muted hover:text-ink'
                  }`}
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          {/* The palette, findable (SPEC-0011 R10). Hidden below lg: the row has
              no room, and the menu carries a Search row instead. */}
          <button
            type="button"
            onClick={() => openPalette()}
            aria-label="Search the site (⌘K or Ctrl K)"
            className="border-hairline text-muted hover:border-accent/40 hover:text-ink hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors lg:inline-flex"
          >
            <svg
              aria-hidden="true"
              width="14"
              height="14"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            >
              <circle cx="8.5" cy="8.5" r="5.5" />
              <path d="M13 13l4.5 4.5" />
            </svg>
            <kbd className="font-sans">⌘K</kbd>
          </button>
          <ThemeToggle />
          <a
            href={asset(profile.resumeFile)}
            className="bg-ink text-paper rounded-full px-4 py-1.5 text-sm font-medium no-underline transition-opacity hover:opacity-90"
          >
            Resume
          </a>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((o) => !o)}
            className="text-ink -mr-1 p-1 lg:hidden"
          >
            <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
            <svg
              aria-hidden="true"
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            >
              {open ? (
                <>
                  <line x1="4" y1="4" x2="16" y2="16" />
                  <line x1="16" y1="4" x2="4" y2="16" />
                </>
              ) : (
                <>
                  <line x1="3" y1="5" x2="17" y2="5" />
                  <line x1="3" y1="10" x2="17" y2="10" />
                  <line x1="3" y1="15" x2="17" y2="15" />
                </>
              )}
            </svg>
          </button>
        </div>
      </nav>
      {open && (
        <ul
          id="mobile-menu"
          className="border-hairline bg-paper space-y-3 border-t px-6 py-4 lg:hidden"
        >
          {LINKS.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                onClick={() => setOpen(false)}
                className="text-muted hover:text-ink block py-1 text-sm no-underline"
              >
                {l.label}
              </a>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                openPalette();
              }}
              className="text-muted hover:text-ink block py-1 text-sm"
            >
              Search
            </button>
          </li>
        </ul>
      )}
      {/* The section rail for the thumb (SPEC-0005 R8): the same eight links,
          one row that scrolls sideways under the bar, below lg only — where
          the link row above is folded into the menu. */}
      <nav aria-label="Sections" className="border-hairline border-t lg:hidden">
        <ul
          ref={rail}
          className="flex [scrollbar-width:none] gap-1 overflow-x-auto overscroll-x-contain px-4 py-1.5 [&::-webkit-scrollbar]:hidden"
        >
          {LINKS.map((l) => (
            <li key={l.href} className="shrink-0">
              <a
                href={l.href}
                aria-current={active === l.href ? 'location' : undefined}
                className={`block rounded-full px-3 py-1.5 text-sm whitespace-nowrap no-underline transition-colors ${
                  active === l.href
                    ? 'bg-accent/10 text-accent font-medium'
                    : 'text-muted hover:text-ink'
                }`}
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
