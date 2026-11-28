import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Arc } from '@/components/Arc';
import type { Role } from '@/content/schema';

/**
 * The lanes on invented careers, for the branches the real one never takes
 * (SPEC-0006 R8). The real roles are rendered through About in sections.test.
 */
const at = new Date('2026-10-02T00:00:00Z');
const role = (over: Partial<Role> & Pick<Role, 'company' | 'period'>): Role => ({
  title: 'Engineer',
  track: 'Mechanical',
  highlights: [],
  domain: 'aerospace',
  ...over,
});
// No beats, turning points, projects or photographs: these tests are about the
// lanes. The panels have their own, in arc-control.test.tsx.
const NONE = { beats: [], turningPoints: [], projects: [], caseStudies: [], frames: [] };
const venture = (over: Partial<Role> & Pick<Role, 'company' | 'period'>): Role =>
  role({ track: 'Electronics', domain: 'entrepreneurial', aside: 'Side venture', ...over });

describe('Arc', () => {
  it('names the drawing in server-rendered markup, not only on the client', () => {
    // The name is one string child: react-dom/server once rendered a name with
    // several children as empty while the client rendered the text, and the
    // mismatch made React re-render the document (SPEC-0011 R9). Asserted on
    // server markup because testing-library's client render never showed it.
    const html = renderToStaticMarkup(
      <Arc
        roles={[role({ company: 'A', period: 'Jan 2020 – Present' })]}
        now={at}
        sources={NONE}
      />,
    );
    expect(html).toMatch(/<span id="arc-title"[^>]*>The career, 2020 to now<\/span>/);
    expect(html).toMatch(/<span id="arc-desc"[^>]*>6 years and 10 months, January 2020 to /);
  });

  it('draws one lane for one discipline, and explains only what is on the page', () => {
    render(
      <Arc
        roles={[role({ company: 'A', period: 'Jan 2020 – Present' })]}
        now={at}
        sources={NONE}
      />,
    );
    const arc = screen.getByRole('group', { name: /The career, 2020 to now/ });
    const lanes = arc.querySelectorAll('[data-arc-lane]');
    expect(lanes).toHaveLength(1);
    expect(lanes[0]).toHaveAttribute('data-arc-lane', 'Mechanical');
    expect(lanes[0]).not.toHaveAttribute('data-arc-alongside');
    expect(lanes[0].querySelectorAll('[data-arc-role]')).toHaveLength(1);
    expect(within(lanes[0] as HTMLElement).getByText('2020 → now')).toBeInTheDocument();
    expect(within(lanes[0] as HTMLElement).getByText('about 7 years')).toBeInTheDocument();
    expect(screen.queryByText(/alongside/)).toBeNull();
    // Nothing ran alongside and there is one industry, so the caption says neither.
    expect(arc).toHaveTextContent('Each discipline on its own lane');
    expect(arc).not.toHaveTextContent(/thin/);
    expect(arc).not.toHaveTextContent(/second shade/);
  });

  it('writes an industry’s name where its shade begins, in full and in short', () => {
    render(
      <Arc
        roles={[
          role({ company: 'A', period: 'Jan 2012 – Dec 2017' }),
          role({ company: 'R', period: 'Jan 2018 – Present', domain: 'rail' }),
        ]}
        now={at}
        sources={NONE}
      />,
    );
    const eras = [...screen.getByRole('group').querySelectorAll('[data-arc-era]')];
    expect(eras.map((e) => e.getAttribute('data-arc-era'))).toEqual(['aerospace', 'rail']);
    // Both forms are in the markup; CSS shows one of them (R8).
    expect(eras[0]).toHaveTextContent('Aerospace');
    expect(eras[0]).toHaveTextContent('Aero');
    // Placed on the same axis as the bars: January 2018 is 72 of 180 months in.
    expect(parseFloat((eras[0] as HTMLElement).style.left)).toBe(0);
    expect(parseFloat((eras[1] as HTMLElement).style.left)).toBeCloseTo((72 / 180) * 100, 2);
    expect(screen.getByRole('group')).toHaveTextContent(/second shade/);
    expect(screen.getByRole('group')).not.toHaveTextContent(/thin/);
  });

  it('draws a venture alongside thin, says so, and names it by its company', () => {
    render(
      <Arc
        roles={[
          role({ company: 'A', period: 'Jan 2020 – Present' }),
          venture({ company: 'V', period: 'Jan 2021 – Dec 2022' }),
        ]}
        now={at}
        sources={NONE}
      />,
    );
    const arc = screen.getByRole('group');
    const lane = arc.querySelector('[data-arc-lane="Electronics"]') as HTMLElement;
    expect(lane).toHaveAttribute('data-arc-alongside');
    expect(within(lane).getByText('2021 → 2022')).toBeInTheDocument();
    expect(within(lane).getByText('2 years')).toBeInTheDocument();
    expect(within(lane).getByText('alongside')).toBeInTheDocument();
    expect(lane.querySelector('[data-arc-era]')).toHaveTextContent(/^V$/);
    expect(lane.querySelectorAll('[data-arc-role="V"]')).toHaveLength(1);
    expect(arc).toHaveTextContent(/A thick bar is full-time work; a thin one ran alongside it\./);
  });

  it('labels only the ticks that have room, and ends the axis at "now"', () => {
    render(
      <Arc
        roles={[role({ company: 'A', period: 'Aug 2011 – Present' })]}
        now={at}
        sources={NONE}
      />,
    );
    const axis = screen.getByRole('group').querySelector('[data-arc-axis]') as HTMLElement;
    // Ticks fall at 2016, 2021 and 2026; 2026 sits under "now" and is a mark without a label.
    expect(axis.querySelectorAll('[data-arc-tick]')).toHaveLength(3);
    expect(axis).toHaveTextContent('2011');
    expect(axis).toHaveTextContent('2016');
    expect(axis).toHaveTextContent('2021');
    expect(axis).not.toHaveTextContent('2026');
    expect(axis).toHaveTextContent('now');
  });
});
