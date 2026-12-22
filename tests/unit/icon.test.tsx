import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DomainIcon, Icon } from '@/components/Icon';
import { ProjectCard } from '@/components/ProjectCard';
import { Arc } from '@/components/Arc';
import { Hero } from '@/components/Hero';
import { projects } from '@/content';
import { domainSchema } from '@/content/schema';
import { domainColor, domainLabel } from '@/lib/domain';

/**
 * The eight line marks (SPEC-0006 R17): drawn once, coloured by discipline,
 * decoration beside a written name and never instead of one.
 */
const svg = (c: HTMLElement) => c.querySelector('svg')!;

describe('the marks', () => {
  it('draws a different mark for every industry, in its discipline’s text colour', () => {
    const drawings = domainSchema.options.map((d) => {
      const { container } = render(<DomainIcon domain={d} size={16} />);
      expect(svg(container).classList.contains(domainColor(d).text), d).toBe(true);
      return svg(container).innerHTML;
    });
    expect(new Set(drawings).size).toBe(domainSchema.options.length);
  });

  it('is hidden from assistive tech, and is a line that takes the text colour', () => {
    for (const name of ['receipt', 'photograph'] as const) {
      const { container } = render(<Icon name={name} size={12} />);
      expect(svg(container)).toHaveAttribute('aria-hidden', 'true');
      expect(svg(container)).toHaveAttribute('stroke', 'currentColor');
      expect(svg(container)).toHaveAttribute('fill', 'none');
      expect(svg(container)).toHaveAttribute('width', '12');
    }
  });
});

describe('where they sit', () => {
  it.each([...new Set(projects.map((p) => p.domain))])(
    'a project card (%s) names its industry beside the mark, and takes its colour',
    (domain) => {
      const project = projects.find((p) => p.domain === domain)!;
      const { container, unmount } = render(<ProjectCard project={project} />);
      const label = screen.getByText(domainLabel(project.domain));
      expect(label.querySelector('svg')).toBeInTheDocument();
      expect(label).toHaveClass(domainColor(project.domain).text);
      expect(container.querySelector('[data-card-rule]')).toHaveClass(
        domainColor(project.domain).bg,
      );
      for (const n of container.querySelectorAll('.tabular')) {
        expect(n).toHaveClass(domainColor(project.domain).text);
      }
      unmount();
    },
  );

  it('every mark on the arc has a written name beside it', () => {
    const { container } = render(<Arc />);
    const marks = [...container.querySelectorAll('svg')];
    expect(marks.length).toBeGreaterThanOrEqual(10);
    for (const m of marks) expect(m.parentElement!.textContent!.trim()).not.toBe('');
  });

  it('marks each receipt cue on the hero', () => {
    const { container } = render(<Hero />);
    const cues = [...container.querySelectorAll('.receipt-cue')];
    expect(cues).toHaveLength(4);
    for (const c of cues) {
      expect(c.querySelector('svg')).toBeInTheDocument();
      expect(c).toHaveTextContent('receipt');
    }
  });
});
