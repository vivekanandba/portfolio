import { describe, it, expect, afterEach } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Arc } from '@/components/Arc';
import { ArcControl } from '@/components/ArcControl';
import type { Role } from '@/content/schema';

/**
 * The arc as the control (SPEC-0006 R15): each industry opens a panel of what
 * the site holds about it. The markup is the server's and works with no
 * JavaScript, every panel shown; ArcControl adds the one-at-a-time behaviour.
 * Invented content, so each branch is visible; sections.test renders today's.
 */
const at = new Date('2026-10-02T00:00:00Z');
const role = (over: Partial<Role> & Pick<Role, 'company' | 'period'>): Role => ({
  title: 'Engineer',
  track: 'Mechanical',
  highlights: [],
  domain: 'aerospace',
  ...over,
});
const roles: Role[] = [
  role({ company: 'A', period: 'Jan 2012 – Dec 2017', title: 'Designer' }),
  role({ company: 'R', period: 'Jan 2018 – Oct 2020', domain: 'rail' }),
  role({ company: 'P', period: 'Nov 2020 – Present', domain: 'ai-native', track: 'Programming' }),
  role({
    company: 'V',
    period: 'Nov 2016 – Present',
    domain: 'entrepreneurial',
    track: 'Electronics',
    aside: 'Side venture',
    title: 'Founder',
  }),
];
const sources = {
  beats: [
    {
      domain: 'aerospace' as const,
      phase: 'Aerospace',
      title: 'Mechanical work',
      body: 'Tooling.',
    },
    { domain: 'entrepreneurial' as const, phase: 'Venture', title: 'The shop', body: 'Repairs.' },
    { domain: 'ai-native' as const, phase: 'AI', title: 'Software', body: 'Apps.' },
  ],
  turningPoints: [{ year: 2014, title: 'The first fixture', domain: 'aerospace' as const }],
  projects: [
    { id: 'nose', title: 'Nose cones', domain: 'aerospace' as const },
    { id: 'bogie', title: 'Bogie frame', domain: 'rail' as const },
  ],
  caseStudies: [{ slug: 'nose-cones', projectId: 'nose' }],
  frames: [
    {
      file: 'media/nose.jpg',
      projectId: 'nose',
      caption: 'Nose cones on a jig',
      href: '/work/nose-cones/',
      alt: 'Two nose cones on a jig',
      credit: 'Photo: Example Ltd.',
      year: 2016,
      domain: 'aerospace' as const,
      // Cropped where the strip crops it: a tall frame to its subject, never a person.
      focus: 'bottom' as const,
    },
  ],
};

const mount = () =>
  render(
    <div id="t">
      <Arc roles={roles} now={at} sources={sources} />
      <ArcControl within="t" />
    </div>,
  );
const panel = (id: string) => document.getElementById(id)!;
const isOpen = (id: string) => panel(id).hasAttribute('data-open');
const button = (name: RegExp) => screen.getByRole('button', { name });

afterEach(() => {
  window.location.hash = '';
});

describe('Arc panels in the server markup', () => {
  it('draws every panel, the first in time open, each era a button that names its panel', () => {
    const html = renderToStaticMarkup(<Arc roles={roles} now={at} sources={sources} />);
    for (const id of ['arc-aerospace', 'arc-entrepreneurial', 'arc-rail', 'arc-ai-native']) {
      expect(html).toContain(`id="${id}"`);
      expect(html).toContain(`aria-controls="${id}"`);
    }
    render(<Arc roles={roles} now={at} sources={sources} />);
    const order = [...document.querySelectorAll('[data-arc-panel]')].map((p) => p.id);
    expect(order).toEqual(['arc-aerospace', 'arc-entrepreneurial', 'arc-rail', 'arc-ai-native']);
    expect(panel('arc-aerospace')).toHaveAttribute('data-open');
    expect(document.querySelectorAll('[data-arc-panel][data-open]')).toHaveLength(1);
    expect(button(/^Aerospace, 2012 to 2017/)).toHaveAttribute('aria-expanded', 'true');
    expect(button(/^Rail, 2018 to 2020/)).toHaveAttribute('aria-expanded', 'false');
    expect(button(/^V, 2016 to now/)).toHaveAttribute('aria-expanded', 'false');
    // No JavaScript, no control: the buttons are withheld by the stylesheet.
    for (const b of screen.getAllByRole('button')) {
      expect(b.closest('[data-needs-js]'), b.textContent ?? '').not.toBeNull();
    }
  });

  it('opens with the beat, then the roles, turning points, projects and photographs', () => {
    render(<Arc roles={roles} now={at} sources={sources} />);
    const aero = within(panel('arc-aerospace'));
    expect(aero.getByRole('heading', { name: 'Mechanical work' })).toBeInTheDocument();
    expect(aero.getByText('Tooling.')).toBeInTheDocument();
    expect(aero.getByText('Designer · A')).toBeInTheDocument();
    expect(aero.getByText('Jan 2012 – Dec 2017')).toBeInTheDocument();
    expect(aero.getByRole('link', { name: /The first fixture/ })).toHaveAttribute(
      'href',
      '#tp-2014',
    );
    // Next's Link drops the trailing slash under jsdom; the built page keeps it.
    expect(aero.getByRole('link', { name: 'Nose cones' })).toHaveAttribute(
      'href',
      expect.stringMatching(/^\/work\/nose-cones\/?$/),
    );
    expect(aero.getByRole('img', { name: 'Two nose cones on a jig' })).toHaveClass('object-bottom');
    expect(aero.getByText('Photo: Example Ltd.')).toBeInTheDocument();
  });

  it('says so when an era has no photograph of my own work, and lists a project without a page unlinked', () => {
    render(<Arc roles={roles} now={at} sources={sources} />);
    const rail = within(panel('arc-rail'));
    expect(rail.queryByRole('img')).toBeNull();
    expect(rail.getByText(/No photograph of my own work from this era/)).toBeInTheDocument();
    expect(rail.getByText('Bogie frame')).toBeInTheDocument();
    expect(rail.queryByRole('link', { name: 'Bogie frame' })).toBeNull();
    // No beat of its own: nothing borrowed from Mechanical work.
    expect(rail.queryByText('Tooling.')).toBeNull();
    // A section with nothing in it is left out, not printed empty.
    expect(rail.queryByText('Turning points')).toBeNull();
  });
});

describe('<ArcControl />', () => {
  it('opens one panel at a time from its era', () => {
    mount();
    fireEvent.click(button(/^Rail/));
    expect(isOpen('arc-rail')).toBe(true);
    expect(isOpen('arc-aerospace')).toBe(false);
    expect(button(/^Rail/)).toHaveAttribute('aria-expanded', 'true');
    expect(button(/^Aerospace/)).toHaveAttribute('aria-expanded', 'false');
    expect(document.querySelectorAll('[data-arc-panel][data-open]')).toHaveLength(1);
  });

  it('moves between eras with the arrow keys, in time order, not lane order', () => {
    mount();
    button(/^Aerospace/).focus();
    fireEvent.keyDown(button(/^Aerospace/), { key: 'ArrowRight' });
    // The venture began in 2016, before rail in 2018, though rail's lane is drawn first.
    expect(document.activeElement).toBe(button(/^V,/));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(button(/^Rail/));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(button(/^V,/));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(button(/^AI-Native/));
    // The last stays last.
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(button(/^AI-Native/));
    // Only left and right (R15): up, down, Home and End still scroll the page.
    for (const key of ['ArrowUp', 'ArrowDown', 'Home', 'End']) {
      const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      document.activeElement!.dispatchEvent(e);
      expect(e.defaultPrevented, key).toBe(false);
      expect(document.activeElement, key).toBe(button(/^AI-Native/));
    }
    for (let i = 0; i < 4; i++) fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(button(/^Aerospace/));
    // Moving focus opens nothing; a press does.
    expect(isOpen('arc-aerospace')).toBe(true);
  });

  it('opens the panel a link points at, on load and when the hash changes', () => {
    window.location.hash = '#arc-rail';
    mount();
    expect(isOpen('arc-rail')).toBe(true);
    expect(isOpen('arc-aerospace')).toBe(false);
    act(() => {
      window.location.hash = '#arc-ai-native';
      window.dispatchEvent(new Event('hashchange'));
    });
    expect(isOpen('arc-ai-native')).toBe(true);
    expect(isOpen('arc-rail')).toBe(false);
  });

  it('opens the panel that holds what a link points at', () => {
    window.location.hash = '#arc-rail-title';
    mount();
    expect(isOpen('arc-rail')).toBe(true);
    expect(isOpen('arc-aerospace')).toBe(false);
  });

  it('ignores a hash that names no panel', () => {
    window.location.hash = '#t';
    mount();
    expect(isOpen('arc-aerospace')).toBe(true);
    act(() => {
      window.location.hash = '#no-such-panel';
      window.dispatchEvent(new Event('hashchange'));
    });
    expect(isOpen('arc-aerospace')).toBe(true);
  });
});
