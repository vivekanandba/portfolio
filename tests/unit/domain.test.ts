import { describe, it, expect } from 'vitest';
import { domainSchema } from '@/content/schema';
import {
  disciplineColor,
  disciplineOf,
  domainColor,
  domainLabel,
  domainShortLabel,
} from '@/lib/domain';

/**
 * The one colour map (SPEC-0006 R14, ADR-0019): hue is the discipline, shade is
 * the industry inside it. Text takes the discipline's hue; a fill takes the
 * industry's shade.
 */
describe('domainColor', () => {
  it('gives every class a complete literal, and the neutral set to a missing domain', () => {
    expect(domainColor('aerospace').fill).toBe('fill-era-aero');
    expect(domainColor(undefined)).toEqual(domainColor('community'));
    expect(domainColor(undefined).text).toBe('text-muted');
  });

  it('writes both industries of a discipline in the discipline’s one text colour', () => {
    expect(domainColor('aerospace').text).toBe('text-mech');
    expect(domainColor('rail').text).toBe('text-mech');
    expect(domainColor('healthcare-robotics').text).toBe('text-accent');
    expect(domainColor('ai-native').text).toBe('text-accent');
    expect(domainColor('entrepreneurial').text).toBe('text-elec');
  });

  it('fills each industry with its own shade, so two inside one discipline stay two', () => {
    const fills = domainSchema.options
      .filter((d) => disciplineOf(d) !== null)
      .map((d) => domainColor(d).bg);
    expect(new Set(fills).size).toBe(fills.length);
    for (const d of domainSchema.options) {
      const c = domainColor(d);
      // One token behind bg, border and fill: a dot, a rule and a bar agree.
      expect(c.border).toBe(c.bg.replace(/^bg-/, 'border-'));
      expect(c.fill).toBe(c.bg.replace(/^bg-/, 'fill-'));
    }
  });
});

describe('disciplineOf', () => {
  it('assigns every domain a discipline, or says it has none', () => {
    expect(disciplineOf('aerospace')).toBe('Mechanical');
    expect(disciplineOf('rail')).toBe('Mechanical');
    expect(disciplineOf('entrepreneurial')).toBe('Electronics');
    expect(disciplineOf('healthcare-robotics')).toBe('Programming');
    expect(disciplineOf('ai-native')).toBe('Programming');
    // Community work belongs to no discipline and stays neutral.
    expect(disciplineOf('community')).toBeNull();
    expect(disciplineOf(undefined)).toBeNull();
  });

  it('colours a domain’s text as its discipline is coloured', () => {
    for (const d of domainSchema.options) {
      const discipline = disciplineOf(d);
      if (discipline) expect(domainColor(d).text, d).toBe(disciplineColor(discipline).text);
    }
  });

  it('gives a discipline the swatch of the industry it began in', () => {
    expect(disciplineColor('Mechanical')).toEqual({ text: 'text-mech', bg: 'bg-era-aero' });
    expect(disciplineColor('Electronics')).toEqual({ text: 'text-elec', bg: 'bg-era-elec' });
    expect(disciplineColor('Programming')).toEqual({ text: 'text-accent', bg: 'bg-era-ai' });
  });
});

describe('domainLabel', () => {
  it('names a known domain the way the hero writes it, and has a word for none', () => {
    expect(domainLabel('healthcare-robotics')).toBe('Healthcare Robotics');
    expect(domainLabel('ai-native')).toBe('AI-Native');
    expect(domainLabel(undefined)).toBe('Other');
  });

  it('has a short form for a narrow screen, never longer than the full one', () => {
    expect(domainShortLabel('healthcare-robotics')).toBe('Health');
    expect(domainShortLabel('aerospace')).toBe('Aero');
    expect(domainShortLabel(undefined)).toBe('Other');
    for (const d of domainSchema.options) {
      expect(domainShortLabel(d).length, d).toBeLessThanOrEqual(domainLabel(d).length);
    }
  });
});
