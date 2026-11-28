import type { Discipline, Domain } from '@/content/schema';

type DomainClasses = { text: string; bg: string; border: string; fill: string };

/**
 * The one colour table (SPEC-0006 R14, ADR-0019): colour means discipline,
 * shade means industry. Text takes the discipline's colour, so aerospace and
 * rail both write in amber; a fill takes the industry's own shade, so two
 * industries inside one discipline stay two. A second shade is a fill beside a
 * label, never text. A ring is a line on its own, so `border` takes the
 * discipline's text colour, which holds 4.5:1; a second shade drawn as a 1px
 * ring did not. Community work has no discipline and stays neutral.
 *
 * Class strings are complete literals — Tailwind's scanner cannot see
 * constructed names, so never template these.
 */
const DOMAIN_CLASSES: Record<Domain, DomainClasses> = {
  aerospace: {
    text: 'text-mech',
    bg: 'bg-era-aero',
    border: 'border-mech',
    fill: 'fill-era-aero',
  },
  rail: {
    text: 'text-mech',
    bg: 'bg-era-rail',
    border: 'border-mech',
    fill: 'fill-era-rail',
  },
  entrepreneurial: {
    text: 'text-elec',
    bg: 'bg-era-elec',
    border: 'border-elec',
    fill: 'fill-era-elec',
  },
  'healthcare-robotics': {
    text: 'text-accent',
    bg: 'bg-era-health',
    border: 'border-accent',
    fill: 'fill-era-health',
  },
  'ai-native': {
    text: 'text-accent',
    bg: 'bg-era-ai',
    border: 'border-accent',
    fill: 'fill-era-ai',
  },
  community: { text: 'text-muted', bg: 'bg-muted', border: 'border-muted', fill: 'fill-muted' },
};

export function domainColor(domain?: Domain): DomainClasses {
  return DOMAIN_CLASSES[domain ?? 'community'];
}

/** The discipline an industry belongs to; `null` where the work has none. */
const DISCIPLINE_OF: Record<Domain, Discipline | null> = {
  aerospace: 'Mechanical',
  rail: 'Mechanical',
  entrepreneurial: 'Electronics',
  'healthcare-robotics': 'Programming',
  'ai-native': 'Programming',
  community: null,
};

export function disciplineOf(domain?: Domain): Discipline | null {
  return domain ? DISCIPLINE_OF[domain] : null;
}

/** A discipline's own colour: its text, and its main shade as the swatch. */
const DISCIPLINE_CLASSES: Record<Discipline, { text: string; bg: string }> = {
  Mechanical: { text: 'text-mech', bg: 'bg-era-aero' },
  Electronics: { text: 'text-elec', bg: 'bg-era-elec' },
  Programming: { text: 'text-accent', bg: 'bg-era-ai' },
};

export function disciplineColor(discipline: Discipline): { text: string; bg: string } {
  return DISCIPLINE_CLASSES[discipline];
}

/** The display name of a domain, as the hero and the arc's labels write it. */
const DOMAIN_LABELS: Record<Domain, string> = {
  aerospace: 'Aerospace',
  rail: 'Rail',
  'healthcare-robotics': 'Healthcare Robotics',
  'ai-native': 'AI-Native',
  entrepreneurial: 'Entrepreneurship',
  community: 'Community',
};

export function domainLabel(domain?: Domain): string {
  return domain ? DOMAIN_LABELS[domain] : 'Other';
}

/** The same name where there is no room for it: a narrow screen, a short bar (R8). */
const DOMAIN_SHORT_LABELS: Record<Domain, string> = {
  aerospace: 'Aero',
  rail: 'Rail',
  'healthcare-robotics': 'Health',
  'ai-native': 'AI',
  entrepreneurial: 'Venture',
  community: 'Community',
};

export function domainShortLabel(domain?: Domain): string {
  return domain ? DOMAIN_SHORT_LABELS[domain] : 'Other';
}
