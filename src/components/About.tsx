import { Arc } from './Arc';
import { ArcControl } from './ArcControl';
import { Section } from './Section';

/** "The Arc" — the throughline drawn, each industry opening its own beats and evidence. */
export function About() {
  return (
    <Section id="about" eyebrow="The Arc" title="From aerospace precision to AI-native products">
      <p className="max-w-content text-muted mb-10 text-lg leading-relaxed">
        A rare full-stack-of-disciplines throughline — aerospace precision, hands-on electronics and
        entrepreneurship, FDA-cleared medical robotics, and now zero-to-one AI as an internal
        technical co-founder — each chapter compounding into how the next was built.
      </p>
      {/* The fifteen years drawn, and each industry opens what I did there:
          the beats, roles, turning points, projects and photographs (SPEC-0006
          R8, R15). */}
      <Arc />
      <ArcControl within="about" />
    </Section>
  );
}
