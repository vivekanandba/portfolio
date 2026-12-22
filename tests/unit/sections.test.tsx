import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { Hero } from '@/components/Hero';
import { About } from '@/components/About';
import { Experience } from '@/components/Experience';
import { AiPractice } from '@/components/AiPractice';
import { Skills } from '@/components/Skills';
import { Recommendations } from '@/components/Recommendations';
import { Timeline } from '@/components/Timeline';
import { Credentials } from '@/components/Credentials';
import { Contact } from '@/components/Contact';
import {
  aiPracticeSteps,
  caseStudies,
  caseStudyByProjectId,
  certifications,
  profile,
  featuredProjects,
  featuredRecommendations,
  languages,
  recommendations,
  pullQuote,
  secondaryProjects,
  skills,
  roles,
} from '@/content';
import { arcModel, arcSentence, yearOf } from '@/lib/arc';
import { domainLabel, domainShortLabel } from '@/lib/domain';
import { PALETTE_EVENT } from '@/lib/palette';
import { Writing } from '@/components/Writing';

describe('Hero', () => {
  it('leads with the positioning headline, states the name, and shows the primary CTAs', () => {
    render(<Hero />);
    // The H1 is now the positioning claim, not the name.
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/production AI/i);
    expect(screen.getByText(profile.name)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /view work/i })).toHaveAttribute('href', '#work');
    expect(screen.getByRole('link', { name: /download resume/i })).toHaveAttribute(
      'href',
      expect.stringContaining(profile.resumeFile),
    );
  });

  it('shows the domain-arc badge instead of availability copy', () => {
    render(<Hero />);
    expect(screen.getByText(profile.heroDomains.join(' → '))).toBeInTheDocument();
    // Screen-reader alternative without the arrow glyphs.
    expect(screen.getByText(profile.heroDomains.join(', '))).toBeInTheDocument();
    expect(screen.queryByText(/open to/i)).not.toBeInTheDocument();
  });

  it('shows the story-proof grid and the computed breadth summary', () => {
    render(<Hero />);
    // One narrative proof per era.
    expect(screen.getByText(profile.heroStat.value)).toBeInTheDocument();
    expect(screen.getByText('in production at sub-100ms')).toBeInTheDocument();
    expect(screen.getByText('FDA-cleared')).toBeInTheDocument();
    expect(screen.getByText('15,000+ repairs')).toBeInTheDocument();
    // Breadth summary is computed, not hardcoded.
    const years = new Date().getFullYear() - profile.careerStartYear;
    expect(
      screen.getByText(
        (_, el) =>
          el?.tagName === 'P' &&
          new RegExp(`${years}\\+ yrs.*5 fields.*${caseStudies.length} projects`).test(
            el.textContent ?? '',
          ),
      ),
    ).toBeInTheDocument();
  });

  it('opens every headline number’s receipt: what it counts, where, and its source (SPEC-0006 R16)', () => {
    const { container } = render(<Hero />);
    const receipts = [...container.querySelectorAll<HTMLDetailsElement>('details.receipt')];
    expect(receipts).toHaveLength(profile.heroProofs.length);
    for (const [i, d] of receipts.entries()) {
      const proof = profile.heroProofs[i];
      // Closed until asked; the number is the control.
      expect(d.open, proof.value).toBe(false);
      expect(d.querySelector('summary'), proof.value).toHaveTextContent(proof.value);
      const terms = [...d.querySelectorAll('dt')].map((t) => t.textContent);
      expect(terms, proof.value).toEqual(['Counts', 'Where', 'Source']);
    }
    const byValue = (v: string) => receipts[profile.heroProofs.findIndex((p) => p.value === v)];
    // The patent's receipt carries the registry link the card used to be.
    expect(
      within(byValue('US patent')).getByRole('link', { name: /patents\.google\.com/ }),
    ).toHaveAttribute('href', expect.stringContaining('patents.google.com'));
    expect(within(byValue('FDA-cleared')).getByText(/K213279/)).toBeInTheDocument();
    // A source that covers one figure of two says so beside the link.
    const gadjoy = within(byValue('15,000+ repairs'));
    expect(gadjoy.getByRole('link', { name: /maps\.google\.com/ })).toBeInTheDocument();
    expect(gadjoy.getByText('15,000+ is my own estimate, not a tally')).toBeInTheDocument();
    // No public record: said in those words, not hidden.
    expect(
      within(byValue('430k/day')).getByText('No public record linked yet'),
    ).toBeInTheDocument();
    expect(within(byValue('430k/day')).getByRole('link', { name: /Playground/ })).toHaveAttribute(
      'href',
      expect.stringMatching(/^\/work\/playground\/?$/),
    );
  });

  it('links the summary’s years to the journey and its project count to the index', () => {
    render(<Hero />);
    expect(screen.getByRole('link', { name: /\d+\+ yrs/ })).toHaveAttribute('href', '#journey');
    expect(
      screen.getByRole('link', { name: new RegExp(`${caseStudies.length} projects`) }),
    ).toHaveAttribute('href', expect.stringMatching(/^\/work\/?$/));
  });

  it('renders the brand constellation with tiered orgs', () => {
    render(<Hero />);
    expect(screen.getByText('Built for · shipped at')).toBeInTheDocument();
    for (const org of ['ISRO', 'Alstom', 'Godrej & Boyce', 'Siemens', 'BEL']) {
      expect(screen.getByText(org)).toBeInTheDocument();
    }
  });

  it('no longer carries a hand-written timeline — the arc draws it (SPEC-0006 R7)', () => {
    const { container } = render(<Hero />);
    expect(screen.queryByText(/A350 XWB structures/)).toBeNull();
    expect(screen.queryByText('’11')).toBeNull();
    expect(container.querySelector('#top ol')).toBeNull();
  });

  it('states the current role and name in the hero eyebrow', () => {
    render(<Hero />);
    // Scope to the eyebrow line — the org also appears in the marquee.
    const eyebrow = screen.getByText(profile.name).closest('p');
    expect(eyebrow).toHaveTextContent(profile.currentRole.title);
    expect(eyebrow).toHaveTextContent(profile.currentRole.org);
  });
});

describe('About (The Arc)', () => {
  it('shows every beat once, as the opening of its industry’s panel (SPEC-0006 R4)', () => {
    render(<About />);
    for (const beat of profile.arc) {
      // As a heading: the arc above names the venture too.
      const headings = screen.getAllByRole('heading', { name: beat.title });
      expect(headings, beat.title).toHaveLength(1);
      expect(headings[0].closest('[data-arc-panel]'), beat.title).not.toBeNull();
    }
  });

  it('gives every industry on the arc one button and one panel (SPEC-0006 R15)', () => {
    render(<About />);
    const model = arcModel(roles);
    const eras = model.lanes.flatMap((l) => l.eras);
    const buttons = [...document.querySelectorAll('#about [data-arc-open]')];
    expect(buttons).toHaveLength(eras.length);
    for (const b of buttons) {
      const target = document.getElementById(b.getAttribute('aria-controls') ?? '');
      expect(target?.hasAttribute('data-arc-panel'), b.getAttribute('aria-label') ?? '').toBe(true);
    }
    expect(document.querySelectorAll('#about [data-arc-panel]')).toHaveLength(eras.length);
  });

  it('draws the fifteen years as a group whose description is computed from the roles', () => {
    render(<About />);
    const model = arcModel(roles);
    const arc = screen.getByRole('group', { name: /2011/ });
    expect(arc).toHaveAccessibleName(expect.stringContaining(arcSentence(model, domainLabel)));
    expect(arc.querySelector('#arc-title')?.textContent).toBe(
      `The career, ${yearOf(model.axis.start)} to now`,
    );
    // One bar per role, one lane per discipline (SPEC-0006 R8).
    expect(arc.querySelectorAll('[data-arc-role]')).toHaveLength(roles.length);
    expect([...arc.querySelectorAll('[data-arc-lane]')].map((l) => l.dataset.arcLane)).toEqual(
      model.lanes.map((l) => l.track),
    );
    expect(arc.querySelectorAll('[data-arc-alongside]')).toHaveLength(
      model.lanes.filter((l) => l.alongside).length,
    );
  });

  it('is three disciplines in the order each began, the middle one alongside', () => {
    render(<About />);
    const lanes = [
      ...screen.getByRole('group', { name: /2011/ }).querySelectorAll('[data-arc-lane]'),
    ];
    expect(lanes.map((l) => (l as HTMLElement).dataset.arcLane)).toEqual([
      'Mechanical',
      'Electronics',
      'Programming',
    ]);
    expect(lanes.map((l) => l.hasAttribute('data-arc-alongside'))).toEqual([false, true, false]);
  });

  it('names every industry where it begins, and a venture by its company — the visible alternative', () => {
    render(<About />);
    const model = arcModel(roles);
    const arc = screen.getByRole('group', { name: /2011/ });
    const labels = [...arc.querySelectorAll('[data-arc-era]')].map((e) => e.textContent);
    const expected = model.lanes.flatMap((lane) =>
      lane.eras.map((era) =>
        lane.alongside
          ? era.companies.join(' · ')
          : `${domainShortLabel(era.domain)}${domainLabel(era.domain)}`,
      ),
    );
    expect(labels).toEqual(expected);
  });

  it('draws nothing but the lanes and their buttons: no project dots, no turning-point markers', () => {
    render(<About />);
    const arc = screen.getByRole('group', { name: /2011/ });
    // Every positioned mark is a role's bar, an industry's label or the button over it.
    const marks = [...arc.querySelectorAll('[data-arc-track] [style]')];
    expect(marks.length).toBeGreaterThan(0);
    for (const m of marks) {
      expect(
        ['data-arc-role', 'data-arc-era', 'data-arc-open'].some((a) => m.hasAttribute(a)),
      ).toBe(true);
    }
    expect(arc.querySelectorAll('a, [data-arc-panel]')).toHaveLength(0);
    // One industry mark per label (R17), and no other drawing.
    const labels = arc.querySelectorAll('[data-arc-era]');
    expect(arc.querySelectorAll('svg')).toHaveLength(labels.length);
    for (const l of labels) expect(l.querySelectorAll('svg')).toHaveLength(1);
    for (const b of arc.querySelectorAll('button')) expect(b).toHaveAttribute('data-arc-open');
  });
});

describe('Experience (Selected Work)', () => {
  it('renders every featured project (first four visible, the rest disclosed)', () => {
    render(<Experience />);
    for (const p of featuredProjects.slice(0, 4)) {
      expect(screen.getByRole('heading', { name: p.title })).toBeInTheDocument();
    }
    // The remaining flagships stay in the DOM behind the ShowMore disclosure.
    for (const p of featuredProjects.slice(4)) {
      expect(screen.getByRole('heading', { name: p.title, hidden: true })).toBeInTheDocument();
    }
    expect(
      screen.getByRole('button', { name: new RegExp(`all ${featuredProjects.length} flagships`) }),
    ).toHaveAttribute('aria-expanded', 'false');
  });

  it('renders the era chapters with every secondary project (disclosed)', () => {
    render(<Experience />);
    expect(screen.getByRole('heading', { name: /more across the arc/i })).toBeInTheDocument();
    for (const p of secondaryProjects) {
      expect(
        screen.getByRole('heading', { name: new RegExp(p.title), hidden: true }),
      ).toBeInTheDocument();
    }
  });

  it('expands the flagship grid on ShowMore click', () => {
    render(<Experience />);
    const button = screen.getByRole('button', {
      name: new RegExp(`all ${featuredProjects.length} flagships`),
    });
    fireEvent.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    for (const p of featuredProjects) {
      expect(screen.getByRole('heading', { name: p.title })).toBeInTheDocument();
    }
  });

  it('links every flagship with a case study and renders external proof links', () => {
    render(<Experience />);
    const caseStudyLinks = screen.getAllByRole('link', {
      name: /read the full project/i,
      hidden: true,
    });
    const flagshipsWithStudies = featuredProjects.filter((p) => caseStudyByProjectId.has(p.id));
    expect(caseStudyLinks).toHaveLength(flagshipsWithStudies.length);
    for (const link of caseStudyLinks) {
      // next/link normalizes the trailing slash away outside the real build
      // (trailingSlash lives in next.config); e2e asserts the slashed URLs.
      expect(link).toHaveAttribute('href', expect.stringMatching(/^\/work\/[a-z0-9-]+\/?$/));
    }
    // External proof links open in a new tab with the safe rel.
    const appStore = screen.getByRole('link', { name: /app store/i, hidden: true });
    expect(appStore).toHaveAttribute('target', '_blank');
    expect(appStore).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByRole('link', { name: /product page/i, hidden: true })).toBeInTheDocument();
  });
});

describe('AiPractice (How I direct AI agents)', () => {
  it('renders every step with its proof metric', () => {
    render(<AiPractice />);
    for (const step of aiPracticeSteps) {
      expect(screen.getByText(step.name)).toBeInTheDocument();
      expect(screen.getByText(step.proof.value)).toBeInTheDocument();
    }
  });
});

describe('Skills', () => {
  it('renders each category heading', () => {
    render(<Skills />);
    for (const group of skills) {
      expect(screen.getByText(group.category)).toBeInTheDocument();
    }
  });

  it('makes every pill a button that opens the palette prepared with that skill (SPEC-0011 R13)', () => {
    const seen = vi.fn();
    window.addEventListener(PALETTE_EVENT, seen as EventListener, { once: true });
    render(<Skills />);
    const first = skills[0].items[0];
    const pill = screen.getByRole('button', { name: first });
    fireEvent.click(pill);
    expect((seen.mock.calls[0][0] as CustomEvent).detail).toEqual({ query: first });
    // No pill is left as a list item with a hover and nowhere to go.
    const pills = document.querySelectorAll('#skills li');
    for (const li of pills) expect(li.querySelector('button')).not.toBeNull();
  });
});

describe('Recommendations', () => {
  it('opens with one voice, large, on a band above the cards (SPEC-0010 R10)', () => {
    render(<Recommendations />);
    const band = document.getElementById('pull-quote')!;
    expect(band).not.toBeNull();
    expect(band.querySelector('blockquote')!.className).toContain('font-display');
    expect(band.textContent).toContain(pullQuote!.excerpt);
    expect(band.textContent).toContain(pullQuote!.name);
    // The band precedes the section's shell, not sits inside the card grid.
    expect(band.closest('section')!.id).toBe('recommendations');
    expect(band.nextElementSibling!.querySelector('h2')).not.toBeNull();
  });

  it('gives each card the hover the project cards have', () => {
    render(<Recommendations />);
    const card = screen.getByText(featuredRecommendations[0].name).closest('li')!;
    expect(card.className).toContain('hover:border-accent/40');
    expect(card.className).toContain('motion-safe:hover:-translate-y-1');
  });

  it('shows each curated testimonial with attribution and links to the full page', () => {
    render(<Recommendations />);
    for (const r of featuredRecommendations) {
      // The pulled voice appears twice: on the band and on its card.
      expect(screen.getAllByText(r.name).length).toBeGreaterThanOrEqual(1);
    }
    // next/link normalizes the trailing slash away outside the real build
    // (trailingSlash lives in next.config); e2e asserts the slashed URL.
    expect(
      screen.getByRole('link', {
        name: new RegExp(`all ${recommendations.length} recommendations`, 'i'),
      }),
    ).toHaveAttribute('href', expect.stringMatching(/^\/recommendations\/?$/));
  });
});

describe('Timeline', () => {
  it('renders each role with its company', () => {
    render(<Timeline />);
    for (const role of roles) {
      // As a heading: the fold's control also carries the company, for screen
      // readers (SPEC-0011 R16), and that is not what this asserts.
      expect(
        screen.getByRole('heading', {
          name: new RegExp(role.company.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
        }),
      ).toBeInTheDocument();
    }
  });
});

describe('Credentials', () => {
  it('shows the patent reference number', () => {
    render(<Credentials />);
    expect(screen.getByText(/US12343195B2/)).toBeInTheDocument();
  });

  it('renders every certification as a verifying link (disclosed), and the languages', () => {
    render(<Credentials />);
    for (const c of certifications.slice(0, 3)) {
      // Accessible name is the aria-label; the list sits behind a ShowMore disclosure.
      expect(
        screen.getByRole('link', {
          name: `${c.name} — ${c.authority}, ${c.date}`,
          hidden: true,
        }),
      ).toHaveAttribute('href', c.url);
    }
    for (const l of languages) {
      expect(screen.getByText(l.name)).toBeInTheDocument();
    }
  });
});

describe('Contact', () => {
  it('exposes a mailto link and resume download', () => {
    render(<Contact />);
    expect(screen.getByRole('link', { name: profile.email })).toHaveAttribute(
      'href',
      `mailto:${profile.email}`,
    );
    expect(screen.getByRole('link', { name: /resume/i })).toHaveAttribute(
      'href',
      expect.stringContaining(profile.resumeFile),
    );
  });

  it('closes on a line in my voice, authored in profile (SPEC-0010 R9)', () => {
    render(<Contact />);
    expect(screen.getByText(profile.closingLine)).toBeInTheDocument();
    expect(profile.closingLine).toMatch(/\b(I|me|my)\b/);
  });

  it('shows the current year and a build-time freshness stamp', () => {
    render(<Contact />);
    expect(screen.getByText(new RegExp(`© ${new Date().getFullYear()}`))).toBeInTheDocument();
    expect(screen.getByText(/Last updated/)).toBeInTheDocument();
  });
});

describe('Contact pulse (SPEC-0010 R12)', () => {
  it('links the last change to its pull request, and the specs and rules to the specs', () => {
    render(<Contact pulse={{ pr: 122, specs: 12, rules: 165 }} />);
    // Named in full for a links list, still containing what it shows (WCAG 2.5.3).
    expect(screen.getByRole('link', { name: 'pull request #122' })).toHaveAttribute(
      'href',
      'https://github.com/vivekanandba/portfolio/pull/122',
    );
    expect(screen.getByRole('link', { name: '12 specs, 165 rules in force' })).toHaveAttribute(
      'href',
      'https://github.com/vivekanandba/portfolio/tree/main/specs',
    );
  });

  it('names no pull request where the build could not tell', () => {
    render(<Contact pulse={{ pr: null, specs: 12, rules: 165 }} />);
    expect(screen.queryByText(/last change/)).toBeNull();
    expect(screen.getByRole('link', { name: '12 specs, 165 rules in force' })).toBeInTheDocument();
  });
});

describe('Writing (landing cards)', () => {
  it('makes the whole card the link, with the title underlining on hover', () => {
    render(<Writing />);
    const link = screen
      .getAllByRole('link')
      .find((a) => /\/writing\/[a-z0-9-]+/.test(a.getAttribute('href') ?? ''))!;
    expect(link.className).toContain('after:absolute');
    expect(link.closest('li')!.className).toContain('group');
    expect(link.className).toMatch(/group-hover:underline/);
  });
});
